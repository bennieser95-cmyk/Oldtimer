import { z } from "zod";

// Keine Standardwerte in diesen Schemas: `.partial()` würde sie beim PATCH einsetzen und Daten überschreiben.

const text = (max: number) => z.string().trim().min(1, "Bitte ausfüllen").max(max, `Höchstens ${max} Zeichen`);
const textOpt = (max: number) => z.string().trim().max(max, `Höchstens ${max} Zeichen`).nullish();
const datum = z.iso.date("Bitte ein gültiges Datum angeben");
const ganz = (min: number, max: number) =>
  z.number("Bitte eine Zahl angeben").int("Bitte eine ganze Zahl angeben").min(min, `Mindestens ${min}`).max(max, `Höchstens ${max}`);
const zahl = (min: number, max: number) =>
  z.number("Bitte eine Zahl angeben").min(min, `Mindestens ${String(min).replace(".", ",")}`).max(max, `Höchstens ${max}`);
const monat = ganz(1, 12);
const bar = zahl(0.5, 6);
const cent = ganz(0, 100_000_000);

export const ZUSTAENDE = ["1", "1-", "2+", "2", "2-", "3+", "3", "3-", "4+", "4", "4-", "5"] as const;
export const GETRIEBE = ["schaltung", "automatik", "halbautomatik"] as const;
export const KRAFTSTOFFE = ["benzin", "diesel", "gas", "elektro", "sonstiges"] as const;
export const BEREICHE = ["motor", "reifen", "bremsen", "elektrik", "karosserie", "innenraum", "sonstiges"] as const;
export const PRIORITAETEN = ["niedrig", "mittel", "hoch"] as const;
export const DOKUMENTARTEN = ["fahrzeugschein", "gutachten", "rechnung", "versicherung", "sonstiges"] as const;
export const TERMINARTEN = ["hu", "service", "versicherung", "treffen", "sonstiges"] as const;
export const KOSTENARTEN = ["werkstatt", "teile", "versicherung", "steuer", "pflege", "sonstiges"] as const;

export const fahrzeugSchema = z.object({
  marke: text(60),
  modell: text(80),
  kmStand: ganz(0, 9_999_999),
  kraftstoff: z.enum(KRAFTSTOFFE),
  kennzeichen: textOpt(15),
  baujahr: ganz(1880, 2100).nullish(),
  erstzulassung: datum.nullish(),
  fin: textOpt(30),
  farbe: textOpt(60),
  zustand: z.enum(ZUSTAENDE).nullish(),
  getriebe: z.enum(GETRIEBE).nullish(),
  leistungPs: ganz(1, 3000).nullish(), // kW wird berechnet
  hubraumCcm: ganz(1, 30_000).nullish(),
  zylinder: ganz(1, 24).nullish(),
  saisonVon: monat.nullish(),
  saisonBis: monat.nullish(),
  notizen: textOpt(5000),
  // Tank
  tankvolumenL: zahl(1, 500).nullish(),
  tankstandPct: ganz(0, 100).nullish(),
  // Reifen
  reifenGroesse: textOpt(40),
  druckSollVorne: bar.nullish(),
  druckSollHinten: bar.nullish(),
  druckIstVorne: bar.nullish(),
  druckIstHinten: bar.nullish(),
  druckGemessenAm: datum.nullish(),
  reifenBaujahrVorne: ganz(1950, 2100).nullish(),
  reifenBaujahrHinten: ganz(1950, 2100).nullish(),
  // Motor
  motorcode: textOpt(40),
  motorBaujahr: ganz(1880, 2100).nullish(),
  motorKm: ganz(0, 9_999_999).nullish(),
  motorUeberholtAm: datum.nullish(),
  oelSorte: textOpt(40),
  oelwechselAm: datum.nullish(),
  oelwechselKm: ganz(0, 9_999_999).nullish(),
  oelIntervallKm: ganz(100, 100_000).nullish(),
  oelIntervallMonate: ganz(1, 120).nullish(),
  huFaelligAm: datum.nullish(),
});

const fahrzeugId = z.uuid();

export const aufgabeSchema = z.object({
  fahrzeugId,
  titel: text(120),
  beschreibung: textOpt(5000),
  bereich: z.enum(BEREICHE),
  prioritaet: z.enum(PRIORITAETEN),
  faelligAm: datum.nullish(),
  erledigtAm: datum.nullish(),
});

export const tankungSchema = z.object({
  fahrzeugId,
  datum,
  kmStand: ganz(0, 9_999_999),
  liter: zahl(0.1, 1000),
  betragCent: cent,
  vollgetankt: z.boolean(),
  tankstelle: textOpt(120),
  notiz: textOpt(1000),
});

export const terminSchema = z.object({
  fahrzeugId,
  titel: text(120),
  art: z.enum(TERMINARTEN),
  datum,
  uhrzeit: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Bitte als HH:MM angeben").nullish(),
  ort: textOpt(200),
  erinnerungTage: ganz(0, 90).nullish(), // null = keine Erinnerung
  erledigt: z.boolean(),
  notiz: textOpt(1000),
});

export const kostenSchema = z.object({
  fahrzeugId,
  datum,
  kategorie: z.enum(KOSTENARTEN),
  betragCent: cent,
  beschreibung: text(200),
});

export const dokumentSchema = z.object({
  fahrzeugId,
  titel: text(120),
  art: z.enum(DOKUMENTARTEN),
});

/** Beim Ändern darf ein Eintrag nicht auf ein anderes Fahrzeug umziehen. */
export const fahrzeugPatch = fahrzeugSchema.partial();
export const aufgabePatch = aufgabeSchema.omit({ fahrzeugId: true }).partial();
export const tankungPatch = tankungSchema.omit({ fahrzeugId: true }).partial();
export const terminPatch = terminSchema.omit({ fahrzeugId: true }).partial();
export const kostenPatch = kostenSchema.omit({ fahrzeugId: true }).partial();
export const dokumentPatch = dokumentSchema.omit({ fahrzeugId: true }).partial();

type Voll<T> = { [K in keyof T]-?: Exclude<T[K], undefined> };
type Zeile<S extends z.ZodType> = Voll<z.output<S>> & { id: string; erstelltAm: string };

export type Bild = { id: string; breite: number; hoehe: number };
/** `bilder` ist sortiert, das erste ist das Titelbild. */
export type Fahrzeug = Zeile<typeof fahrzeugSchema> & { bilder: Bild[] };
export type Aufgabe = Zeile<typeof aufgabeSchema>;
export type Tankung = Zeile<typeof tankungSchema>;
export type Termin = Zeile<typeof terminSchema>;
export type Kosten = Zeile<typeof kostenSchema>;
export type Dokument = Zeile<typeof dokumentSchema> & { dateiname: string; mime: string; groesse: number };

export type FahrzeugEingabe = z.input<typeof fahrzeugSchema>;
export type AufgabeEingabe = z.input<typeof aufgabeSchema>;
export type TankungEingabe = z.input<typeof tankungSchema>;
export type TerminEingabe = z.input<typeof terminSchema>;
export type KostenEingabe = z.input<typeof kostenSchema>;
export type DokumentEingabe = z.input<typeof dokumentSchema>;

export const MAX_BILD_BYTES = 15 * 1024 * 1024;
export const MAX_DOKUMENT_BYTES = 20 * 1024 * 1024;
export const MAX_BILDER = 30;
export const DOKUMENT_MIMES = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;
