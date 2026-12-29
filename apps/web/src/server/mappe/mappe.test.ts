import { writeFileSync } from "node:fs";
import path from "node:path";
import { inflateSync } from "node:zlib";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import type { Aufgabe, Dokument, Fahrzeug, Kosten, Tankung, Termin } from "@oldtimer/shared";
import { mappeErzeugen } from "./mappe.ts";

const heute = "2026-12-28";
const leer = {
  id: "f", erstelltAm: heute, marke: "Porsche", modell: "911 Carrera 3.2", kmStand: 57_300, kraftstoff: "benzin", bilder: [],
  ...Object.fromEntries(
    ["kennzeichen", "baujahr", "erstzulassung", "fin", "farbe", "zustand", "getriebe", "leistungPs", "hubraumCcm", "zylinder", "saisonVon", "saisonBis",
      "notizen", "tankvolumenL", "tankstandPct", "reifenGroesse", "druckSollVorne", "druckSollHinten", "druckIstVorne", "druckIstHinten",
      "druckGemessenAm", "reifenBaujahrVorne", "reifenBaujahrHinten", "motorcode", "motorBaujahr", "motorKm", "motorUeberholtAm", "oelSorte",
      "oelwechselAm", "oelwechselKm", "oelIntervallKm", "oelIntervallMonate", "huFaelligAm"].map((k) => [k, null]),
  ),
} as unknown as Fahrzeug;
const nichts = { aufgaben: [], tankungen: [], termine: [], kosten: [], dokumente: [], bilder: [], heute };

const lang = "Vergaser zerlegt, gereinigt und neu bedüst. Die Größe der Düsen steht im Heft, café crème inklusive 🚗. ".repeat(6) +
  "Donaudampfschifffahrtsgesellschaftskapitänsmützenhalterungsbefestigungsschraubenschlüsselaufbewahrungskoffer".repeat(2);
const tag = (i: number) => new Date(Date.UTC(2019, 0, 1) + i * 86_400_000).toISOString().slice(0, 10);
const reihe = <T>(n: number, bau: (i: number) => object) => Array.from({ length: n }, (_, i) => ({ id: `${i}`, fahrzeugId: "f", erstelltAm: tag(i), ...bau(i) }) as T);
const seiten = (pdf: Buffer) => pdf.toString("latin1").match(/\/Type \/Page\b/g)!.length;
/** Mit MAPPE_AUS=<Ordner> werden die PDFs zum Ansehen gespeichert. */
const speichern = (name: string, pdf: Buffer) => process.env.MAPPE_AUS && writeFileSync(path.join(process.env.MAPPE_AUS, name), pdf);
const bild = async (breite: number, hoehe: number, farbe: string) => ({
  daten: await sharp({ create: { width: breite, height: hoehe, channels: 3, background: farbe } }).webp().toBuffer(),
});

/** Liest den Text aus dem PDF: Glyphen-Nummern über die ToUnicode-Tabellen von pdfkit zurückübersetzen. */
function pdfText(pdf: Buffer): string {
  const roh = pdf.toString("latin1");
  const objekte = new Map([...roh.matchAll(/(\d+) 0 obj\n([\s\S]*?)\nendobj/g)].map((m) => [m[1]!, m[2]!]));
  const strom = (o: string) => {
    const [, kopf, daten] = o.match(/^([\s\S]*?)stream\n([\s\S]*)\nendstream$/) ?? [];
    return kopf?.includes("FlateDecode") && !kopf.includes("/Image") ? inflateSync(Buffer.from(daten!, "latin1")).toString("latin1") : "";
  };
  const tabellen = new Map<string, string[]>();
  for (const [, name, nr] of roh.matchAll(/\/(F\d+) (\d+) 0 R/g)) {
    const cmap = strom(objekte.get(objekte.get(nr!)!.match(/\/ToUnicode (\d+) 0 R/)![1]!)!);
    const liste = cmap.match(/\[([^\]]*)\]/)![1]!.match(/<[0-9a-f ]*>/g)!;
    tabellen.set(name!, liste.map((h) => String.fromCharCode(...(h.match(/[0-9a-f]{4}/g) ?? []).map((c) => parseInt(c, 16)))));
  }
  const zeilen: string[] = [];
  for (const o of objekte.values()) {
    for (const [, block] of strom(o).matchAll(/BT\n([\s\S]*?)\nET/g)) {
      const tabelle = tabellen.get(block!.match(/\/(F\d+) /)![1]!)!;
      zeilen.push([...block!.matchAll(/<([0-9a-f]+)>/g)].flatMap((m) => m[1]!.match(/.{4}/g)!).map((g) => tabelle[parseInt(g, 16)]).join(""));
    }
  }
  return zeilen.join("\n");
}
const textMit = async (notizen: string) => pdfText(await mappeErzeugen({ fahrzeug: { ...leer, notizen }, ...nichts }));

describe("Zeichen, die die Schrift nicht kann", () => {
  it.each([
    ["Auto-Emoji", "🚗", "□"],
    ["Familie (ZWJ-Folge)", "👨‍👩‍👧", "□"],
    ["Hautton", "👍🏽", "□"],
    ["Flagge", "🇩🇪", "□"],
    ["Herz mit Variantenauswahl", "❤️", "□"],
    ["Keycap", "1️⃣", "□"],
    ["Chinesisch", "保时捷", "□□□"],
    ["Arabisch", "بورش", "□□□□"],
  ])("%s wird zu sichtbaren Platzhaltern", async (_, eingabe, erwartet) => {
    const text = await textMit(`vor ${eingabe} nach`);
    expect(text.split("\n")).toContain(`vor ${erwartet} nach`);
    expect(text).not.toContain("?");
    expect(text).toContain("□ steht für Zeichen");
  });

  it("lässt normalen Text und echte Fragezeichen stehen, ohne Hinweis", async () => {
    // Zerlegtes é, BOM und Nullbreite-Leerzeichen sind kein Grund für einen Platzhalter.
    const text = await textMit("Läuft die Ölpumpe? Größe, cafe\u0301\uFEFF\u200B, 1\u202F000\u00A0km");
    expect(text.split("\n")).toContain("Läuft die Ölpumpe? Größe, café, 1 000\u00A0km");
    expect(text).not.toContain("□");
  });

  it("bereinigt auch Titelseite, Fußzeile und Tabellen", async () => {
    const pdf = await mappeErzeugen({
      ...nichts,
      fahrzeug: { ...leer, marke: "保时捷", kennzeichen: "M 🚗" },
      dokumente: reihe<Dokument>(1, () => ({ titel: "Gutachten 🇩🇪", art: "rechnung", dateiname: "بورش.pdf", mime: "application/pdf", groesse: 1 })),
    });
    speichern("zeichen.pdf", pdf);
    const zeilen = pdfText(pdf).split("\n");
    expect(zeilen).toEqual(expect.arrayContaining(["□□□", "M □", "Gutachten □", "□□□□.pdf", "□□□ 911 Carrera 3.2 · M □"]));
    expect(zeilen.join()).not.toContain("?");
  });
});

describe("Fahrzeugmappe", () => {
  it("lässt beim leeren Fahrzeug alle leeren Abschnitte weg", async () => {
    const pdf = await mappeErzeugen({ fahrzeug: leer, ...nichts });
    speichern("leer.pdf", pdf);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(seiten(pdf)).toBe(2);
  });

  it("übersteht ein kaputtes Bild", async () => {
    const pdf = await mappeErzeugen({ fahrzeug: leer, ...nichts, bilder: [{ daten: Buffer.from("kein Bild") }] });
    expect(seiten(pdf)).toBe(2);
  });

  it("schafft ein volles Fahrzeug mit 300 Tankungen in unter 3 Sekunden", async () => {
    const fahrzeug: Fahrzeug = {
      ...leer, kennzeichen: "M-PX 911H", baujahr: 1987, erstzulassung: "1987-05-12", fin: "WP0ZZZ91ZHS100123", farbe: "Indischrot",
      zustand: "2+", getriebe: "schaltung", leistungPs: 231, hubraumCcm: 3164, zylinder: 6, saisonVon: 4, saisonBis: 10, notizen: lang,
      tankvolumenL: 85, tankstandPct: 62, reifenGroesse: "205/55 ZR16", druckSollVorne: 2.0, druckIstVorne: 1.7, druckSollHinten: 2.5,
      druckIstHinten: 2.5, druckGemessenAm: "2026-12-01", reifenBaujahrVorne: 2019, reifenBaujahrHinten: 2019, motorcode: "930/20",
      motorBaujahr: 1987, motorKm: 57_300, motorUeberholtAm: "2020-03-15", oelSorte: "20W-50", oelwechselAm: "2026-04-02",
      oelwechselKm: 55_000, oelIntervallKm: 10_000, oelIntervallMonate: 12, huFaelligAm: "2026-11-30",
    };
    const daten = {
      fahrzeug, heute,
      aufgaben: reihe<Aufgabe>(30, (i) => ({
        titel: `Arbeit ${i + 1}: Bremsleitungen prüfen`, beschreibung: i % 7 === 0 ? lang : null, bereich: "bremsen",
        prioritaet: "hoch", faelligAm: tag(2900 + i), erledigtAm: i % 2 ? tag(i * 30) : null,
      })),
      tankungen: reihe<Tankung>(300, (i) => ({
        datum: tag(i * 9), kmStand: 20_000 + i * 120, liter: 14 + (i % 3), betragCent: 2800 + i, vollgetankt: i % 5 !== 0,
        tankstelle: "Tankstelle Leopoldstraße", notiz: i % 50 === 0 ? "Zusatz für Ventilsitze eingefüllt" : null,
      })),
      termine: reihe<Termin>(12, (i) => ({
        titel: "Jahrestreffen", art: "treffen", datum: tag(2850 + i * 20), uhrzeit: "10:30", ort: "Schloss Dyck",
        erinnerungTage: 7, erledigt: i < 4, notiz: null,
      })),
      kosten: reihe<Kosten>(60, (i) => ({ datum: tag(i * 45), kategorie: ["werkstatt", "teile", "versicherung", "steuer", "pflege", "sonstiges"][i % 6], betragCent: 12_345 * (i + 1), beschreibung: "Posten" })),
      dokumente: reihe<Dokument>(8, (i) => ({ titel: `Rechnung Motorüberholung ${i + 1}`, art: "rechnung", dateiname: `rechnung-${i}-${"sehr-langer-name-".repeat(6)}.pdf`, mime: "application/pdf", groesse: 1000 })),
      bilder: [await bild(2400, 1600, "#7a1f1f"), await bild(1600, 1200, "#2d4a63"), await bild(900, 1600, "#4c5b3a"), await bild(1600, 900, "#777777")],
    };
    const start = performance.now();
    const pdf = await mappeErzeugen(daten);
    const dauer = performance.now() - start;
    speichern("voll.pdf", pdf);
    console.log(`volle Mappe: ${Math.round(dauer)} ms, ${seiten(pdf)} Seiten, ${Math.round(pdf.length / 1024)} KB`);
    expect(dauer).toBeLessThan(3000);
    expect(seiten(pdf)).toBeGreaterThanOrEqual(14);
    expect(seiten(pdf)).toBeLessThanOrEqual(26);
  });
});
