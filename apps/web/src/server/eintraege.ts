import {
  aufgabePatch, aufgabeSchema, dokumentPatch, kostenPatch, kostenSchema, tankungPatch, tankungSchema, terminPatch, terminSchema,
} from "@oldtimer/shared";
import { and, asc, desc, eq, getTableColumns, inArray, sql, type SQL } from "drizzle-orm";
import type { z } from "zod";
import { db, type Tx } from "./db/index.ts";
import { aufgabe, dokument, fahrzeug, kosten, tankung, termin } from "./db/schema.ts";
import { fahrzeugLaden, fahrzeugSperren } from "./fahrzeuge.ts";
import { id, json, jsonLesen, leer, nichtGefunden, pruefen, route } from "./http.ts";
import { neuesErlaubt } from "./stufe.ts";

// Alle fünf Tabellen haben id, erstelltAm und fahrzeugId. Drizzle kann Vereinigungen von Tabellen
// nicht typisieren, darum rechnet dieser Code stellvertretend mit einer davon.
type Tabelle = typeof aufgabe;
type Zeile = typeof aufgabe.$inferSelect;
type Ressource = {
  tabelle: Tabelle;
  neu?: z.ZodType<{ fahrzeugId: string }>;
  patch: z.ZodType<object>;
  sortierung: SQL[];
  /** Läuft in derselben Transaktion wie das Speichern, das Fahrzeug ist gesperrt. */
  danach?: (tx: Tx, neu: never, alt?: never) => Promise<void>;
};

type Tankung = typeof tankung.$inferSelect;
/** Hebt den km-Stand des Fahrzeugs an. Die jüngste Tankung setzt den Tank auf voll, wenn vollgetankt wurde. */
async function nachTankung(tx: Tx, neu: Tankung, alt?: Tankung) {
  // Wer nur die Notiz einer alten Tankung ändert, soll den Tankstand nicht zurücksetzen.
  const betrifftTank = !alt || alt.datum !== neu.datum || alt.kmStand !== neu.kmStand || alt.vollgetankt !== neu.vollgetankt;
  const [juengste] = await tx.select({ id: tankung.id }).from(tankung).where(eq(tankung.fahrzeugId, neu.fahrzeugId))
    .orderBy(desc(tankung.datum), desc(tankung.kmStand), desc(tankung.erstelltAm)).limit(1);
  await tx.update(fahrzeug).set({
    kmStand: sql`greatest(${fahrzeug.kmStand}, ${neu.kmStand})`,
    ...(betrifftTank && neu.vollgetankt && juengste?.id === neu.id ? { tankstandPct: 100 } : {}),
  }).where(eq(fahrzeug.id, neu.fahrzeugId));
}

const t = (tabelle: unknown) => tabelle as Tabelle;
const RESSOURCEN = {
  aufgaben: { tabelle: aufgabe, neu: aufgabeSchema, patch: aufgabePatch, sortierung: [asc(aufgabe.faelligAm), desc(aufgabe.erstelltAm)] },
  tankungen: { tabelle: t(tankung), neu: tankungSchema, patch: tankungPatch, sortierung: [desc(tankung.datum), desc(tankung.kmStand)], danach: nachTankung },
  termine: { tabelle: t(termin), neu: terminSchema, patch: terminPatch, sortierung: [asc(termin.datum), asc(termin.uhrzeit)] },
  kosten: { tabelle: t(kosten), neu: kostenSchema, patch: kostenPatch, sortierung: [desc(kosten.datum), desc(kosten.erstelltAm)] },
  dokumente: { tabelle: t(dokument), patch: dokumentPatch, sortierung: [desc(dokument.erstelltAm)] },
} satisfies Record<string, Ressource>;
type Name = keyof typeof RESSOURCEN;

const NAMEN = ["aufgaben", "tankungen", "termine", "kosten"];
/** Name aus der Adresse. Dokumente haben eigene Routen, weil dort Dateien dranhängen. */
function ressource(name: string): Name {
  if (!NAMEN.includes(name)) throw nichtGefunden();
  return name as Name;
}

const eigeneFahrzeuge = (nutzerId: string) => db.select({ id: fahrzeug.id }).from(fahrzeug).where(eq(fahrzeug.nutzerId, nutzerId));

type Fest = Name | undefined;
export const liste = (fest?: Fest) => route<{ ressource: string }>(async ({ req, nutzerId, p }) => {
  const { tabelle, sortierung }: Ressource = RESSOURCEN[fest ?? ressource(p.ressource)];
  const nur = new URL(req.url).searchParams.get("fahrzeugId");
  const zeilen = await db.select(getTableColumns(tabelle)).from(tabelle)
    .where(and(inArray(tabelle.fahrzeugId, eigeneFahrzeuge(nutzerId)), nur ? eq(tabelle.fahrzeugId, id(nur)) : undefined))
    .orderBy(...sortierung);
  if (nur && !zeilen.length) await fahrzeugLaden(nutzerId, nur); // leer, weil keine Einträge, oder weil es das Fahrzeug nicht gibt (404)
  return json(zeilen);
});

export const anlegen = () => route<{ ressource: string }>(async ({ req, nutzerId, p }) => {
  const { tabelle, neu: schema, danach }: Ressource = RESSOURCEN[ressource(p.ressource)];
  const e = pruefen(schema!, await jsonLesen(req));
  return json(await db.transaction(async (tx) => {
    await fahrzeugSperren(tx, nutzerId, e.fahrzeugId);
    await neuesErlaubt(nutzerId, e.fahrzeugId, tx);
    const [neu] = await tx.insert(tabelle).values(e as Zeile).returning();
    await danach?.(tx, neu as never);
    return neu;
  }), 201);
});

export const aendern = (fest?: Fest) => route<{ ressource: string; id: string }>(async ({ req, nutzerId, p }) => {
  const { tabelle, patch, danach }: Ressource = RESSOURCEN[fest ?? ressource(p.ressource)];
  const eintragId = id(p.id);
  const e = pruefen(patch, await jsonLesen(req));
  return json(await db.transaction(async (tx) => {
    const [alt] = await tx.select(getTableColumns(tabelle)).from(tabelle).innerJoin(fahrzeug, eq(fahrzeug.id, tabelle.fahrzeugId))
      .where(and(eq(tabelle.id, eintragId), eq(fahrzeug.nutzerId, nutzerId))).for("update");
    if (!alt) throw nichtGefunden();
    if (!Object.keys(e).length) return alt;
    const [neu] = await tx.update(tabelle).set(e).where(eq(tabelle.id, eintragId)).returning();
    await danach?.(tx, neu as never, alt as never);
    return neu;
  }));
});

/** Löscht die Zeile, wenn sie dem Nutzer gehört, sonst 404. */
export async function zeileLoeschen(name: Name, nutzerId: string, eintragId: string) {
  const { tabelle }: Ressource = RESSOURCEN[name];
  const weg = await db.delete(tabelle).where(and(eq(tabelle.id, id(eintragId)), inArray(tabelle.fahrzeugId, eigeneFahrzeuge(nutzerId)))).returning({ id: tabelle.id });
  if (!weg.length) throw nichtGefunden();
}
export const loeschen = () => route<{ ressource: string; id: string }>(async ({ nutzerId, p }) => {
  await zeileLoeschen(ressource(p.ressource), nutzerId, p.id);
  return leer();
});
