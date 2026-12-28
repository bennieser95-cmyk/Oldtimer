import type {
  Aufgabe, Dokument, Fahrzeug, Kosten, Termin,
} from "@oldtimer/shared";
import {
  bigint, boolean, date, doublePrecision, index, integer, pgTable, text, timestamp, uuid,
} from "drizzle-orm/pg-core";

// Spaltennamen entstehen über `casing: "snake_case"` (db/index.ts und drizzle.config.ts).

const zeit = () => timestamp({ withTimezone: true, precision: 3 });
const tag = () => date({ mode: "string" }); // immer "JJJJ-MM-TT", nie Date: keine Zeitzonenverschiebung

// ---- Better Auth (Tabellen- und Feldnamen gibt die Bibliothek vor) ----

export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().notNull().default(false),
  image: text(),
  createdAt: zeit().notNull().defaultNow(),
  updatedAt: zeit().notNull().defaultNow(),
});

const nutzer = () => text().notNull().references(() => user.id, { onDelete: "cascade" });

export const session = pgTable("session", {
  id: text().primaryKey(),
  expiresAt: zeit().notNull(),
  token: text().notNull().unique(),
  createdAt: zeit().notNull().defaultNow(),
  updatedAt: zeit().notNull().defaultNow(),
  ipAddress: text(),
  userAgent: text(),
  userId: nutzer(),
}, (t) => [index().on(t.userId)]);

export const account = pgTable("account", {
  id: text().primaryKey(),
  accountId: text().notNull(),
  providerId: text().notNull(),
  userId: nutzer(),
  accessToken: text(),
  refreshToken: text(),
  idToken: text(),
  accessTokenExpiresAt: zeit(),
  refreshTokenExpiresAt: zeit(),
  scope: text(),
  password: text(),
  createdAt: zeit().notNull().defaultNow(),
  updatedAt: zeit().notNull().defaultNow(),
}, (t) => [index().on(t.userId)]);

export const verification = pgTable("verification", {
  id: text().primaryKey(),
  identifier: text().notNull(),
  value: text().notNull(),
  expiresAt: zeit().notNull(),
  createdAt: zeit().notNull().defaultNow(),
  updatedAt: zeit().notNull().defaultNow(),
}, (t) => [index().on(t.identifier)]);

export const rateLimit = pgTable("rate_limit", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint({ mode: "number" }).notNull(),
});

// ---- Oldtimer Garage (Felder wie in packages/shared/src/schema.ts) ----

const basis = () => ({
  id: uuid().primaryKey().defaultRandom(),
  erstelltAm: zeit().notNull().defaultNow(),
});

export const fahrzeug = pgTable("fahrzeug", {
  ...basis(),
  nutzerId: nutzer(),
  marke: text().notNull(),
  modell: text().notNull(),
  kmStand: integer().notNull(),
  kraftstoff: text().$type<Fahrzeug["kraftstoff"]>().notNull(),
  kennzeichen: text(),
  baujahr: integer(),
  erstzulassung: tag(),
  fin: text(),
  farbe: text(),
  zustand: text().$type<NonNullable<Fahrzeug["zustand"]>>(),
  getriebe: text().$type<NonNullable<Fahrzeug["getriebe"]>>(),
  leistungPs: integer(),
  hubraumCcm: integer(),
  zylinder: integer(),
  saisonVon: integer(),
  saisonBis: integer(),
  notizen: text(),
  tankvolumenL: doublePrecision(),
  tankstandPct: integer(),
  reifenGroesse: text(),
  druckSollVorne: doublePrecision(),
  druckSollHinten: doublePrecision(),
  druckIstVorne: doublePrecision(),
  druckIstHinten: doublePrecision(),
  druckGemessenAm: tag(),
  reifenBaujahrVorne: integer(),
  reifenBaujahrHinten: integer(),
  motorcode: text(),
  motorBaujahr: integer(),
  motorKm: integer(),
  motorUeberholtAm: tag(),
  oelSorte: text(),
  oelwechselAm: tag(),
  oelwechselKm: integer(),
  oelIntervallKm: integer(),
  oelIntervallMonate: integer(),
  huFaelligAm: tag(),
}, (t) => [index().on(t.nutzerId)]);

const zuFahrzeug = () => uuid().notNull().references(() => fahrzeug.id, { onDelete: "cascade" });

export const bild = pgTable("bild", {
  ...basis(),
  fahrzeugId: zuFahrzeug(),
  position: integer().notNull(),
  breite: integer().notNull(),
  hoehe: integer().notNull(),
}, (t) => [index().on(t.fahrzeugId)]);

export const aufgabe = pgTable("aufgabe", {
  ...basis(),
  fahrzeugId: zuFahrzeug(),
  titel: text().notNull(),
  beschreibung: text(),
  bereich: text().$type<Aufgabe["bereich"]>().notNull(),
  prioritaet: text().$type<Aufgabe["prioritaet"]>().notNull(),
  faelligAm: tag(),
  erledigtAm: tag(),
}, (t) => [index().on(t.fahrzeugId)]);

export const tankung = pgTable("tankung", {
  ...basis(),
  fahrzeugId: zuFahrzeug(),
  datum: tag().notNull(),
  kmStand: integer().notNull(),
  liter: doublePrecision().notNull(),
  betragCent: integer().notNull(),
  vollgetankt: boolean().notNull(),
  tankstelle: text(),
  notiz: text(),
}, (t) => [index().on(t.fahrzeugId)]);

export const termin = pgTable("termin", {
  ...basis(),
  fahrzeugId: zuFahrzeug(),
  titel: text().notNull(),
  art: text().$type<Termin["art"]>().notNull(),
  datum: tag().notNull(),
  uhrzeit: text(),
  ort: text(),
  erinnerungTage: integer(),
  erledigt: boolean().notNull(),
  notiz: text(),
}, (t) => [index().on(t.fahrzeugId)]);

export const kosten = pgTable("kosten", {
  ...basis(),
  fahrzeugId: zuFahrzeug(),
  datum: tag().notNull(),
  kategorie: text().$type<Kosten["kategorie"]>().notNull(),
  betragCent: integer().notNull(),
  beschreibung: text().notNull(),
}, (t) => [index().on(t.fahrzeugId)]);

export const dokument = pgTable("dokument", {
  ...basis(),
  fahrzeugId: zuFahrzeug(),
  titel: text().notNull(),
  art: text().$type<Dokument["art"]>().notNull(),
  dateiname: text().notNull(),
  mime: text().notNull(),
  groesse: integer().notNull(),
}, (t) => [index().on(t.fahrzeugId)]);

/** Freischaltung je Konto. Kein Eintrag heißt kostenlos. */
export const stufe = pgTable("stufe", {
  nutzerId: nutzer().primaryKey(),
  testBis: zeit(), // bleibt nach Ablauf stehen: Der Test geht nur einmal
  aboBis: zeit(),
  einmalAm: zeit(),
});
