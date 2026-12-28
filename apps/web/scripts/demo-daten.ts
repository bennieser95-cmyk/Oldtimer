import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  heuteIso, plusTage, type AufgabeEingabe, type FahrzeugEingabe, type KostenEingabe, type TankungEingabe, type TerminEingabe,
} from "@oldtimer/shared";
import { and, eq } from "drizzle-orm";
import { auth } from "../src/server/auth.ts";
import { db } from "../src/server/db/index.ts";
import * as s from "../src/server/db/schema.ts";
import { bildHinzufuegen, fahrzeugLoeschen } from "../src/server/fahrzeuge.ts";

const KONTO = { email: "demo@example.org", password: "oldtimer-demo", name: "Benjamin" };

const tag = (tage: number) => plusTage(heuteIso(), tage);
const jahr = +heuteIso().slice(0, 4);

type Ohne<T> = Omit<T, "fahrzeugId">;
type Demo = {
  bilder: string[];
  fahrzeug: FahrzeugEingabe;
  aufgaben: Ohne<AufgabeEingabe>[];
  tankungen: Ohne<TankungEingabe>[];
  termine: Ohne<TerminEingabe>[];
  kosten: Ohne<KostenEingabe>[];
};

const voll = (tage: number, kmStand: number, liter: number, preisCent: number, tankstelle: string): Ohne<TankungEingabe> =>
  ({ datum: tag(tage), kmStand, liter, betragCent: Math.round(liter * preisCent), vollgetankt: true, tankstelle });

const DEMO: Demo[] = [
  { // alles in Ordnung
    bilder: ["porsche-1.jpg"],
    fahrzeug: {
      marke: "Porsche", modell: "911 Carrera 3.2", kmStand: 57300, kraftstoff: "benzin", kennzeichen: "AB CD 1234 H",
      baujahr: 1987, erstzulassung: "1987-04-15", farbe: "Rot", zustand: "2+", getriebe: "schaltung",
      leistungPs: 231, hubraumCcm: 3164, zylinder: 6, saisonVon: 4, saisonBis: 10,
      notizen: "Winterlager in der Tiefgarage. Batterie hängt am Erhaltungsladegerät.",
      tankvolumenL: 64, tankstandPct: 78,
      reifenGroesse: "205/55 R16 und 225/50 R16", druckSollVorne: 2.0, druckSollHinten: 2.5, druckIstVorne: 2.0, druckIstHinten: 2.4,
      druckGemessenAm: tag(-20), reifenBaujahrVorne: jahr - 3, reifenBaujahrHinten: jahr - 3,
      motorcode: "930/20", motorBaujahr: 1987, motorKm: 57300, oelSorte: "20W-50",
      oelwechselAm: tag(-150), oelwechselKm: 56400, oelIntervallKm: 10000, oelIntervallMonate: 12, huFaelligAm: tag(215),
    },
    aufgaben: [
      { titel: "Ventilspiel prüfen lassen", beschreibung: "Beim nächsten Service mit erledigen.", bereich: "motor", prioritaet: "mittel", faelligAm: tag(100) },
      { titel: "Türdichtung links erneuern", beschreibung: "Leichtes Windgeräusch ab 100 km/h.", bereich: "karosserie", prioritaet: "niedrig" },
      { titel: "Zündkerzen gewechselt", bereich: "motor", prioritaet: "mittel", faelligAm: tag(-150), erledigtAm: tag(-152) },
    ],
    tankungen: [
      voll(-185, 55820, 48.0, 189.9, "Aral, Hauptstraße"),
      voll(-150, 56250, 42.1, 187.9, "Shell, Ringstraße"),
      voll(-105, 56690, 43.3, 191.9, "Aral, Hauptstraße"),
      voll(-68, 57160, 45.9, 184.9, "Esso, Bundesstraße"),
    ],
    termine: [
      { titel: "Frühjahrsservice", art: "service", datum: tag(95), uhrzeit: "09:00", ort: "Werkstatt am Ring", erinnerungTage: 7, erledigt: false },
      { titel: "Klassikertreffen am See", art: "treffen", datum: tag(130), uhrzeit: "10:30", ort: "Seepromenade", erinnerungTage: 3, erledigt: false },
      { titel: "Ölwechsel", art: "service", datum: tag(-150), uhrzeit: "08:30", ort: "Werkstatt am Ring", erledigt: true },
    ],
    kosten: [
      { datum: tag(-150), kategorie: "werkstatt", betragCent: 38650, beschreibung: "Ölwechsel mit Filter und Zündkerzen" },
      { datum: tag(-300), kategorie: "versicherung", betragCent: 21480, beschreibung: "Oldtimer-Versicherung, Jahresbeitrag" },
      { datum: tag(-240), kategorie: "steuer", betragCent: 19100, beschreibung: "Kfz-Steuer mit H-Kennzeichen" },
      { datum: tag(-90), kategorie: "pflege", betragCent: 8990, beschreibung: "Lederpflege und Hartwachs" },
    ],
  },
  { // einiges bald fällig
    bilder: ["mercedes-1.jpg", "mercedes-2.jpg"],
    fahrzeug: {
      marke: "Mercedes-Benz", modell: "300 SL Roadster (W198)", kmStand: 84120, kraftstoff: "benzin", kennzeichen: "XY SL 300 H",
      baujahr: 1958, erstzulassung: "1958-06-08", farbe: "Elfenbein", zustand: "1-", getriebe: "schaltung",
      leistungPs: 215, hubraumCcm: 2996, zylinder: 6,
      notizen: "Mit Hardtop. Nach der Fahrt den Motor kurz im Leerlauf nachkühlen lassen.",
      tankvolumenL: 100, tankstandPct: 35,
      reifenGroesse: "185 VR 15", druckSollVorne: 2.2, druckSollHinten: 2.4, druckIstVorne: 1.9, druckIstHinten: 2.3,
      druckGemessenAm: tag(-45), reifenBaujahrVorne: jahr - 7, reifenBaujahrHinten: jahr - 5,
      motorcode: "M 198", motorBaujahr: 1958, motorKm: 21400, motorUeberholtAm: "2016-03-18", oelSorte: "20W-50",
      oelwechselAm: tag(-345), oelwechselKm: 81900, oelIntervallKm: 3000, oelIntervallMonate: 12, huFaelligAm: tag(40),
    },
    aufgaben: [
      { titel: "Reifendruck vorne auffüllen", bereich: "reifen", prioritaet: "hoch", faelligAm: tag(5) },
      { titel: "Einspritzpumpe einstellen lassen", beschreibung: "Läuft im kalten Zustand etwas unrund.", bereich: "motor", prioritaet: "mittel", faelligAm: tag(38) },
      { titel: "Bremsflüssigkeit gewechselt", bereich: "bremsen", prioritaet: "hoch", erledigtAm: tag(-120) },
    ],
    tankungen: [
      voll(-200, 82650, 71.0, 192.9, "Shell, Ringstraße"),
      voll(-140, 83170, 84.8, 189.9, "Aral, Hauptstraße"),
      voll(-60, 83690, 83.7, 186.9, "Shell, Ringstraße"),
    ],
    termine: [
      { titel: "Hauptuntersuchung", art: "hu", datum: tag(38), uhrzeit: "11:00", ort: "Prüfstelle Nord", erinnerungTage: 14, erledigt: false },
      { titel: "Neues Wertgutachten", art: "versicherung", datum: tag(75), uhrzeit: "14:00", ort: "Sachverständigenbüro", erinnerungTage: 7, erledigt: false },
    ],
    kosten: [
      { datum: tag(-120), kategorie: "werkstatt", betragCent: 64200, beschreibung: "Bremsflüssigkeit und Bremsenprüfung" },
      { datum: tag(-210), kategorie: "teile", betragCent: 129000, beschreibung: "Dichtungssatz Einspritzanlage" },
      { datum: tag(-310), kategorie: "versicherung", betragCent: 148500, beschreibung: "Oldtimer-Versicherung, Jahresbeitrag" },
      { datum: tag(-250), kategorie: "steuer", betragCent: 19100, beschreibung: "Kfz-Steuer mit H-Kennzeichen" },
    ],
  },
  { // überfällig, dazu ein Punkt ohne Angabe (Reifendruck nie gemessen)
    bilder: ["kaefer-1.jpg", "kaefer-2.jpg"],
    fahrzeug: {
      marke: "Volkswagen", modell: "Käfer 1500", kmStand: 132480, kraftstoff: "benzin", kennzeichen: "ZZ VW 67 H",
      baujahr: 1967, erstzulassung: "1967-05-22", farbe: "Beige", zustand: "3", getriebe: "schaltung",
      leistungPs: 44, hubraumCcm: 1493, zylinder: 4, saisonVon: 3, saisonBis: 11,
      tankvolumenL: 40, tankstandPct: 15,
      reifenGroesse: "5.60-15", druckSollVorne: 1.2, druckSollHinten: 1.7,
      reifenBaujahrVorne: jahr - 11, reifenBaujahrHinten: jahr - 11,
      motorBaujahr: 1967, motorKm: 48200, motorUeberholtAm: "2009-09-30", oelSorte: "SAE 30",
      oelwechselAm: tag(-420), oelwechselKm: 129100, oelIntervallKm: 3000, oelIntervallMonate: 12, huFaelligAm: tag(-12),
    },
    aufgaben: [
      { titel: "Neue Reifen kaufen", beschreibung: "Alle vier sind über zehn Jahre alt.", bereich: "reifen", prioritaet: "hoch", faelligAm: tag(-10) },
      { titel: "Ölwechsel machen", beschreibung: "2,5 Liter, Ölsieb mit reinigen.", bereich: "motor", prioritaet: "hoch", faelligAm: tag(-55) },
      { titel: "Blinker hinten rechts prüfen", bereich: "elektrik", prioritaet: "mittel", faelligAm: tag(14) },
      { titel: "Fußmatten ersetzen", bereich: "innenraum", prioritaet: "niedrig" },
    ],
    tankungen: [
      voll(-160, 131560, 31.5, 183.9, "Freie Tankstelle"),
      { datum: tag(-120), kmStand: 131790, liter: 15, betragCent: 2714, vollgetankt: false, tankstelle: "Esso, Bundesstraße", notiz: "Nur kurz nachgetankt" },
      voll(-85, 132090, 29.8, 181.9, "Freie Tankstelle"),
    ],
    termine: [
      { titel: "Hauptuntersuchung", art: "hu", datum: tag(-12), uhrzeit: "10:00", ort: "Prüfstelle Nord", erinnerungTage: 14, erledigt: false, notiz: "Termin verpasst, neu vereinbaren" },
      { titel: "Reifenwechsel", art: "service", datum: tag(9), uhrzeit: "16:30", ort: "Reifenhandel Süd", erinnerungTage: 2, erledigt: false },
    ],
    kosten: [
      { datum: tag(-200), kategorie: "teile", betragCent: 7450, beschreibung: "Verteilerkappe und Zündkabel" },
      { datum: tag(-290), kategorie: "versicherung", betragCent: 9860, beschreibung: "Oldtimer-Versicherung, Jahresbeitrag" },
      { datum: tag(-230), kategorie: "steuer", betragCent: 19100, beschreibung: "Kfz-Steuer mit H-Kennzeichen" },
      { datum: tag(-30), kategorie: "sonstiges", betragCent: 6000, beschreibung: "Stellplatz, Monatsmiete" },
    ],
  },
];

/** Setzt nur das Demo-Konto zurück. Das Konto selbst bleibt bestehen, damit Handy und Browser angemeldet bleiben. */
export async function demoEinspielen() {
  const [vorhanden] = await db.select({ id: s.user.id }).from(s.user).where(eq(s.user.email, KONTO.email));
  let nutzerId = vorhanden?.id;
  if (nutzerId) {
    const password = await (await auth().$context).password.hash(KONTO.password);
    await db.update(s.user).set({ name: KONTO.name }).where(eq(s.user.id, nutzerId));
    await db.update(s.account).set({ password }).where(and(eq(s.account.userId, nutzerId), eq(s.account.providerId, "credential")));
    for (const f of await db.select({ id: s.fahrzeug.id }).from(s.fahrzeug).where(eq(s.fahrzeug.nutzerId, nutzerId))) await fahrzeugLoeschen(nutzerId, f.id);
  } else {
    nutzerId = (await auth().api.signUpEmail({ body: KONTO })).user.id;
  }
  // Das Demo-Konto hat mehrere Fahrzeuge, also ein laufendes Abo.
  await db.delete(s.stufe).where(eq(s.stufe.nutzerId, nutzerId));
  await db.insert(s.stufe).values({ nutzerId, aboBis: new Date(`${tag(365)}T12:00:00Z`) });

  for (const d of DEMO) {
    const [f] = await db.insert(s.fahrzeug).values({ ...d.fahrzeug, nutzerId }).returning({ id: s.fahrzeug.id });
    const fahrzeugId = f!.id;
    const mit = <T>(zeilen: T[]) => zeilen.map((z) => ({ ...z, fahrzeugId }));
    await db.insert(s.aufgabe).values(mit(d.aufgaben));
    await db.insert(s.tankung).values(mit(d.tankungen));
    await db.insert(s.termin).values(mit(d.termine));
    await db.insert(s.kosten).values(mit(d.kosten));
    for (const b of d.bilder) await bildHinzufuegen(nutzerId, fahrzeugId, await readFile(path.join(import.meta.dirname, "demo-bilder", b)));
  }
  console.log(`Demo-Daten sind da. Anmelden mit ${KONTO.email} / ${KONTO.password}`);
}

export async function demoFallsLeer() {
  if (!(await db.select({ id: s.user.id }).from(s.user).limit(1)).length) await demoEinspielen();
}
