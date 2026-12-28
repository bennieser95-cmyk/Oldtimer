import {
  FREIE_FAHRZEUGE, fahrzeugMoeglich, gesperrteFahrzeuge, GESPERRT_STATUS, TEST_TAGE, unbegrenzt, type Stufe, type Stufenaktion,
} from "@oldtimer/shared";
import { count, eq, isNull, sql, type SQL } from "drizzle-orm";
import { db, type Tx } from "./db/index.ts";
import { fahrzeug, stufe, user } from "./db/schema.ts";
import { Fehler } from "./http.ts";

/** Noch gibt es keine echte Zahlung. Ohne die Variable lässt sich nichts freischalten, sonst kaufte jeder gratis. */
const simuliert = () => process.env.KAUF_SIMULIERT === "1";

export async function stufeLaden(nutzerId: string, q: Tx | typeof db = db): Promise<Stufe> {
  const [z] = await q.select().from(stufe).where(eq(stufe.nutzerId, nutzerId));
  const jetzt = new Date();
  const [art, bis] =
    z?.einmalAm ? (["einmal", null] as const)
    : z?.aboBis && z.aboBis > jetzt ? (["abo", z.aboBis] as const)
    : z?.testBis && z.testBis > jetzt ? (["test", z.testBis] as const)
    : (["kostenlos", null] as const);
  return { art, bis: bis?.toISOString() ?? null, testMoeglich: !z?.testBis, simuliert: simuliert() };
}

/** Jede Aktion ist eine einzige Anweisung, ein doppelter Klick kann also nichts durcheinanderbringen. */
export async function stufeAendern(nutzerId: string, aktion: Stufenaktion): Promise<Stufe> {
  if (!simuliert()) throw new Fehler(503, "Käufe sind noch nicht möglich.");
  type Werte = { testBis?: SQL; aboBis?: SQL; einmalAm?: SQL };
  const setzen = (neu: Werte, vorhanden: Werte, nurWenn?: SQL) =>
    db.insert(stufe).values({ nutzerId, ...neu })
      .onConflictDoUpdate({ target: stufe.nutzerId, set: vorhanden, setWhere: nurWenn })
      .returning({ nutzerId: stufe.nutzerId });

  if (aktion === "testen") {
    const testBis = sql`now() + make_interval(days => ${TEST_TAGE})`;
    if (!(await setzen({ testBis }, { testBis }, isNull(stufe.testBis))).length)
      throw new Fehler(409, "Der Test wurde schon genutzt. Bitte das Abo oder den Einmalkauf wählen.");
  } else if (aktion === "abo") {
    // greatest() übergeht NULL: Ein laufendes Abo wird ab seinem Ende verlängert, sonst ab jetzt.
    await setzen({ aboBis: sql`now() + interval '1 year'` }, { aboBis: sql`greatest(${stufe.aboBis}, now()) + interval '1 year'` });
  } else if (aktion === "einmal") {
    await setzen({ einmalAm: sql`now()` }, { einmalAm: sql`coalesce(${stufe.einmalAm}, now())` });
  } else await db.delete(stufe).where(eq(stufe.nutzerId, nutzerId));
  return stufeLaden(nutzerId);
}

/** In der Transaktion vor dem Anlegen. Die Sperre auf den Nutzer reiht gleichzeitige Anfragen ein. */
export async function fahrzeugErlaubt(tx: Tx, nutzerId: string) {
  await tx.select({ id: user.id }).from(user).where(eq(user.id, nutzerId)).for("no key update");
  const [stand] = await tx.select({ anzahl: count() }).from(fahrzeug).where(eq(fahrzeug.nutzerId, nutzerId));
  if (!fahrzeugMoeglich(stand!.anzahl, (await stufeLaden(nutzerId, tx)).art))
    throw new Fehler(GESPERRT_STATUS, `Kostenlos sind höchstens so viele Fahrzeuge möglich: ${FREIE_FAHRZEUGE}. Für weitere bitte unter „Konto“ den Test, das Abo oder den Einmalkauf wählen.`);
}

/** Vor allem Neuen an einem Fahrzeug. Den Besitz prüft der Aufrufer vorher (404 vor 402). */
export async function neuesErlaubt(nutzerId: string, fahrzeugId: string, q: Tx | typeof db = db) {
  const { art } = await stufeLaden(nutzerId, q);
  if (unbegrenzt(art)) return;
  const autos = await q.select({ id: fahrzeug.id, erstelltAm: fahrzeug.erstelltAm }).from(fahrzeug).where(eq(fahrzeug.nutzerId, nutzerId));
  const gesperrt = gesperrteFahrzeuge(autos.map((f) => ({ id: f.id, erstelltAm: f.erstelltAm.toISOString() })), art);
  // Die ID aus der Anfrage darf auch groß geschrieben sein, die Datenbank findet sie trotzdem.
  if (gesperrt.has(fahrzeugId.toLowerCase()))
    throw new Fehler(GESPERRT_STATUS, "Bei diesem Fahrzeug ist Neues gesperrt. Bitte unter „Konto“ freischalten. Ansehen, Ändern und Exportieren gehen weiter.");
}
