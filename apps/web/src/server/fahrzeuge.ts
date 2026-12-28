import { MAX_BILDER, type Bild, type Fahrzeug } from "@oldtimer/shared";
import { and, asc, count, eq, max } from "drizzle-orm";
import { bildAblegen } from "./dateien.ts";
import { db, type Tx } from "./db/index.ts";
import { bild, dokument, fahrzeug } from "./db/schema.ts";
import { Fehler, nichtGefunden } from "./http.ts";
import { bildSchluesselAlle, dokumentSchluessel, entfernen } from "./speicher.ts";
import { neuesErlaubt } from "./stufe.ts";

const eigenes = (nutzerId: string, id?: string) => and(eq(fahrzeug.nutzerId, nutzerId), id ? eq(fahrzeug.id, id) : undefined);

const alsBild = (b: typeof bild.$inferSelect): Bild => ({ id: b.id, breite: b.breite, hoehe: b.hoehe });
export const alsFahrzeug = ({ nutzerId: _, erstelltAm, ...f }: typeof fahrzeug.$inferSelect, bilder: Bild[]): Fahrzeug =>
  ({ ...f, erstelltAm: erstelltAm.toISOString(), bilder });

/** Fahrzeuge des Nutzers mit Bildern, ältestes zuerst. */
export async function fahrzeugeLaden(nutzerId: string, id?: string): Promise<Fahrzeug[]> {
  const [autos, bilder] = await Promise.all([
    db.select().from(fahrzeug).where(eigenes(nutzerId, id)).orderBy(asc(fahrzeug.erstelltAm), asc(fahrzeug.id)),
    db.select({ bild }).from(bild).innerJoin(fahrzeug, eq(bild.fahrzeugId, fahrzeug.id)).where(eigenes(nutzerId, id)).orderBy(asc(bild.position)),
  ]);
  const je = Map.groupBy(bilder, (z) => z.bild.fahrzeugId);
  return autos.map((f) => alsFahrzeug(f, (je.get(f.id) ?? []).map((z) => alsBild(z.bild))));
}

/** Ein eigenes Fahrzeug oder 404. */
export async function fahrzeugLaden(nutzerId: string, id: string): Promise<Fahrzeug> {
  const [f] = await fahrzeugeLaden(nutzerId, id);
  if (!f) throw nichtGefunden();
  return f;
}

/** Sperrt das Fahrzeug bis zum Ende der Transaktion, oder 404. */
export async function fahrzeugSperren(tx: Tx, nutzerId: string, id: string) {
  const [f] = await tx.select({ id: fahrzeug.id }).from(fahrzeug).where(eigenes(nutzerId, id)).for("update");
  if (!f) throw nichtGefunden();
}

export async function fahrzeugLoeschen(nutzerId: string, id: string) {
  const schluessel = await db.transaction(async (tx) => {
    await fahrzeugSperren(tx, nutzerId, id); // hält gleichzeitige Uploads auf, sonst blieben deren Dateien liegen
    const bilder = await tx.select({ id: bild.id }).from(bild).where(eq(bild.fahrzeugId, id));
    const dokumente = await tx.select({ id: dokument.id }).from(dokument).where(eq(dokument.fahrzeugId, id));
    await tx.delete(fahrzeug).where(eq(fahrzeug.id, id));
    return [...bilder.flatMap((b) => bildSchluesselAlle(nutzerId, b.id)), ...dokumente.map((d) => dokumentSchluessel(nutzerId, d.id))];
  });
  await entfernen(schluessel);
}

const zuViele = () => new Fehler(409, `Höchstens ${MAX_BILDER} Bilder je Fahrzeug.`);

export async function bildHinzufuegen(nutzerId: string, fahrzeugId: string, inhalt: Buffer): Promise<Bild> {
  // Vorab prüfen, damit niemand umsonst auf die Verarbeitung wartet. Verbindlich zählt erst die Transaktion unten.
  if ((await fahrzeugLaden(nutzerId, fahrzeugId)).bilder.length >= MAX_BILDER) throw zuViele();
  await neuesErlaubt(nutzerId, fahrzeugId);
  const id = crypto.randomUUID();
  try {
    const masse = await bildAblegen(inhalt, nutzerId, id);
    return await db.transaction(async (tx) => {
      await fahrzeugSperren(tx, nutzerId, fahrzeugId);
      const [stand] = await tx.select({ anzahl: count(), letzte: max(bild.position) }).from(bild).where(eq(bild.fahrzeugId, fahrzeugId));
      if (stand!.anzahl >= MAX_BILDER) throw zuViele();
      const [neu] = await tx.insert(bild).values({ id, fahrzeugId, position: (stand!.letzte ?? -1) + 1, ...masse }).returning();
      return alsBild(neu!);
    });
  } catch (e) {
    await entfernen(bildSchluesselAlle(nutzerId, id));
    throw e;
  }
}
