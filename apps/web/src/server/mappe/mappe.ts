import { readFileSync } from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import sharp from "sharp";
import {
  APP_NAME, FARBEN, TEXTE, barText, datumText, durchschnittsverbrauch, euroText, kmText, kostenUebersicht,
  kwAusPs, offeneAufgaben, pruefpunkte, saisonText, verbrauchJeTankung, zahlText,
  type Aufgabe, type Dokument, type Fahrzeug, type Kosten, type Kostenart, type Tankung, type Termin,
} from "@oldtimer/shared";

export type MappeDaten = {
  fahrzeug: Fahrzeug;
  aufgaben: Aufgabe[];
  tankungen: Tankung[];
  termine: Termin[];
  kosten: Kosten[];
  dokumente: Dokument[];
  /** In der Reihenfolge des Fahrzeugs, das erste ist das Titelbild. */
  bilder: { daten: Buffer }[];
  heute?: string;
};

// Schriften immer als Buffer: als Pfad registriert dauert eine Mappe 40 statt 1 Sekunde.
const schrift = (name: string) => readFileSync(path.join(process.cwd(), "src/server/mappe/schrift", `PlusJakartaSans-${name}.ttf`));
let schriften: { normal: Buffer; halb: Buffer; fett: Buffer } | undefined;

const F = FARBEN.hell;
const SEITE = { b: 595.28, h: 841.89 };
const RAND = 48;
const BREITE = SEITE.b - 2 * RAND;
const UNTEN = SEITE.h - 64; // darunter steht nur die Fußzeile

/** Steht für jedes Zeichen, das die eingebettete Schrift nicht kann. In allen drei Schnitten enthalten. */
const PLATZHALTER = "□";
const HINWEIS = `${PLATZHALTER} steht für Zeichen, die diese Mappe nicht darstellen kann, etwa Emojis oder chinesische Schrift. In der App sind sie zu sehen.`;
/** Ein Emoji aus mehreren Codepunkten ist ein Graphem und bekommt nur einen Platzhalter. */
const grapheme = new Intl.Segmenter("de", { granularity: "grapheme" });

type Schnitt = "normal" | "halb" | "fett";
type Stil = { groesse?: number; schnitt?: Schnitt; farbe?: string };
type Spalte = { titel: string; breite: number; rechts?: boolean };
/** Eine Zelle ist ein Text oder Haupttext plus grauer Zusatz darunter. */
type Zelle = string | { text: string; zusatz?: string | null; farbe?: string };
type Paar = [string, string | null | undefined];

/** JPEG ohne Drehfehler; ein kaputtes Bild fehlt in der Mappe, statt sie zu verhindern. */
async function jpeg(daten: Buffer, b: number, h: number, fit: "cover" | "inside") {
  try {
    return await sharp(daten).rotate().resize(b, h, { fit, withoutEnlargement: true })
      .flatten({ background: "#ffffff" }).jpeg({ quality: 80 }).toBuffer({ resolveWithObject: true });
  } catch {
    return null;
  }
}

/** Server laufen oft in UTC, der Kalendertag soll trotzdem stimmen. */
const tagInBerlin = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(d);

export async function mappeErzeugen({ fahrzeug: f, aufgaben, tankungen, termine, kosten, dokumente, bilder, heute = tagInBerlin() }: MappeDaten): Promise<Buffer> {
  const s = (schriften ??= { normal: schrift("Regular"), halb: schrift("SemiBold"), fett: schrift("Bold") });
  const [titelbild, ...weitere] = await Promise.all(
    // Titelbild im Seitenverhältnis des Rahmens beschneiden, alle anderen ganz zeigen.
    bilder.map((b, i) => (i === 0 ? jpeg(b.daten, 1400, 1050, "cover") : jpeg(b.daten, 1400, 1400, "inside"))),
  );

  const name = `${f.marke} ${f.modell}`;
  const doc = new PDFDocument({
    size: "A4", margin: 0, bufferPages: true, lang: "de-DE", displayTitle: true,
    font: s.normal as unknown as string, // sonst lädt pdfkit erst Helvetica
    info: { Title: `Fahrzeugmappe ${name}`, Author: APP_NAME },
  });
  for (const [k, v] of Object.entries(s)) doc.registerFont(k, v);
  const teile: Buffer[] = [];
  const fertig = new Promise<Buffer>((ok, fehler) => {
    doc.on("data", (t: Buffer) => teile.push(t));
    doc.on("end", () => ok(Buffer.concat(teile)));
    doc.on("error", fehler);
  });

  let y = RAND;
  const neueSeite = () => { doc.addPage(); y = RAND; };
  const platz = (h: number) => { if (y + h > UNTEN) neueSeite(); };
  const stil = ({ groesse = 10, schnitt = "normal", farbe = F.text }: Stil = {}) => doc.font(schnitt).fontSize(groesse).fillColor(farbe);

  let ersetzt = false;
  /** Ersetzt Zeichen, die die Schrift nicht kennt, sichtbar. Steuer- und Formatzeichen entfallen. */
  const sauber = (t: string) => {
    const zeichen = (doc as unknown as { _font: { font: { hasGlyphForCodePoint(c: number): boolean } } })._font.font;
    const kann = (z: string) => zeichen.hasGlyphForCodePoint(z.codePointAt(0)!);
    const einheitlich = t.replace(/\r\n?|[\u2028\u2029]/g, "\n").replace(/\t/g, " ").replace(/[\u2010\u2011]/g, "-").normalize("NFC");
    // Der Normalfall ohne fremde Zeichen spart die Zerlegung in Grapheme.
    if (Array.from(einheitlich).every((z) => z === "\n" || kann(z))) return einheitlich;
    return Array.from(grapheme.segment(einheitlich), ({ segment }) => {
      if (segment === "\n") return segment;
      const sichtbar = Array.from(segment.replace(/[\p{Cc}\p{Cf}\p{Variation_Selector}]/gu, ""), (z) => (!kann(z) && /\p{Zs}/u.test(z) ? " " : z));
      if (sichtbar.every(kann)) return sichtbar.join("");
      ersetzt = true;
      return PLATZHALTER;
    }).join("");
  };

  /** Eigener Umbruch: auch überlange Wörter bleiben in der Spalte und nichts wird abgeschnitten. */
  const umbrechen = (text: string, breite: number, st: Stil): string[] => {
    stil(st);
    const passt = (t: string) => doc.widthOfString(t) <= breite;
    const zeilen: string[] = [];
    for (const absatz of sauber(text).trim().split("\n")) {
      let zeile = "";
      for (let wort of absatz.split(" ").filter(Boolean)) {
        const mit = zeile ? `${zeile} ${wort}` : wort;
        if (passt(mit)) { zeile = mit; continue; }
        if (zeile) zeilen.push(zeile);
        while (!passt(wort) && wort.length > 1) {
          let n = wort.length - 1;
          while (n > 1 && !passt(wort.slice(0, n))) n--;
          zeilen.push(wort.slice(0, n));
          wort = wort.slice(n);
        }
        zeile = wort;
      }
      zeilen.push(zeile);
    }
    return zeilen;
  };
  const schreibe = (t: string, x: number, yy: number, st: Stil, breite?: number, rechts = false) => {
    stil(st);
    const text = sauber(t);
    doc.text(text, rechts && breite != null ? x + breite - doc.widthOfString(text) : x, yy, { lineBreak: false });
  };
  /** Fließtext über die ganze Breite, bricht auch über Seiten um. */
  const absatz = (text: string, st: Stil = {}, zeile = 15) => {
    for (const z of umbrechen(text, BREITE, st)) {
      platz(zeile);
      schreibe(z, RAND, y, st);
      y += zeile;
    }
  };

  const abschnitt = (titel: string, mindestens = 90) => {
    if (y > RAND) y += 26;
    platz(40 + mindestens);
    doc.roundedRect(RAND, y + 3, 5, 17, 2.5).fill(F.akzentKraeftig);
    schreibe(titel, RAND + 14, y, { groesse: 17, schnitt: "fett" });
    y += 36;
  };
  const zwischentitel = (titel: string, mindestens = 40) => {
    platz(22 + mindestens);
    schreibe(titel, RAND, y, { groesse: 11.5, schnitt: "halb" });
    y += 22;
  };

  /** Beschriftung links, Wert rechts fett, wie im Datenblatt der App. Leere Werte fallen weg. */
  const daten = (paare: Paar[]) => {
    const voll = paare.filter((p): p is [string, string] => !!p[1]);
    const spalte = (BREITE - 24) / 2;
    for (let i = 0; i < voll.length; i += 2) {
      const reihe = voll.slice(i, i + 2).map(([titel, wert]) => ({ titel, zeilen: umbrechen(wert, spalte - 104, { schnitt: "halb" }) }));
      const h = Math.max(...reihe.map((r) => r.zeilen.length)) * 14 + 11;
      platz(h);
      reihe.forEach((r, j) => {
        const x = RAND + j * (spalte + 24);
        schreibe(r.titel, x, y + 5, { farbe: F.text2 });
        r.zeilen.forEach((z, n) => schreibe(z, x + 104, y + 5 + n * 14, { schnitt: "halb" }, spalte - 104, true));
        doc.moveTo(x, y + h).lineTo(x + spalte, y + h).lineWidth(0.6).stroke(F.linie);
      });
      y += h;
    }
  };

  // doc.table() kürzt mehrzeilige Zellen ohne Meldung, deshalb selbst gezeichnet.
  const tabelle = (spalten: Spalte[], reihen: Zelle[][]) => {
    const x = spalten.map((_, i) => RAND + spalten.slice(0, i).reduce((a, sp) => a + sp.breite, 0));
    const innen = (i: number) => spalten[i]!.breite - 14;
    const kopf = () => {
      doc.roundedRect(RAND, y, BREITE, 21, 7).fill(F.flaeche2);
      spalten.forEach((sp, i) => schreibe(sp.titel, x[i]! + 7, y + 5, { groesse: 8.5, schnitt: "halb", farbe: F.text2 }, innen(i), sp.rechts));
      y += 24;
    };
    platz(24 + 30);
    kopf();
    for (const reihe of reihen) {
      const zellen = reihe.map((z, i) => {
        const zelle = typeof z === "string" ? { text: z } : z;
        const oben: Stil = { groesse: 9, farbe: zelle.farbe };
        const unten: Stil = { groesse: 8, farbe: F.text2 };
        return [
          ...umbrechen(zelle.text, innen(i), oben).map((t) => ({ t, st: oben })),
          ...(zelle.zusatz ? umbrechen(zelle.zusatz, innen(i), unten).map((t) => ({ t, st: unten })) : []),
        ];
      });
      const n = Math.max(...zellen.map((z) => z.length));
      const h = n * 12.5 + 9;
      // Kurze Zeilen bleiben zusammen, nur seitenlange werden geteilt.
      if (y + h > UNTEN && h < UNTEN - RAND - 24) { neueSeite(); kopf(); }
      y += 4;
      for (let l = 0; l < n; l++) {
        if (y + 12.5 > UNTEN) { neueSeite(); kopf(); }
        zellen.forEach((z, i) => z[l] && schreibe(z[l]!.t, x[i]! + 7, y, z[l]!.st, innen(i), spalten[i]!.rechts));
        y += 12.5;
      }
      y += 5;
      doc.moveTo(RAND, y).lineTo(RAND + BREITE, y).lineWidth(0.6).stroke(F.linie);
    }
  };

  /** Große Kennzahlen nebeneinander auf grauen Karten. */
  const karten = (werte: [string, string][]) => {
    if (!werte.length) return;
    const b = (BREITE - (werte.length - 1) * 10) / werte.length;
    platz(58);
    werte.forEach(([titel, wert], i) => {
      const x = RAND + i * (b + 10);
      doc.roundedRect(x, y, b, 54, 14).fill(F.hintergrund);
      schreibe(titel, x + 14, y + 10, { groesse: 8.5, farbe: F.text2 });
      let groesse = 17;
      stil({ schnitt: "fett" });
      const text = sauber(wert);
      while (groesse > 9 && stil({ groesse, schnitt: "fett" }).widthOfString(text) > b - 28) groesse--;
      schreibe(wert, x + 14, y + 24, { groesse, schnitt: "fett" });
    });
    y += 58;
  };

  // Titelseite
  doc.roundedRect(RAND, y, 34, 6, 3).fill(F.akzentKraeftig);
  y += 18;
  schreibe("Fahrzeugmappe", RAND, y, { groesse: 11, schnitt: "halb" });
  schreibe(APP_NAME, RAND, y, { groesse: 11, farbe: F.text2 }, BREITE, true);
  y += 32;
  if (titelbild) {
    const h = BREITE * 0.75;
    doc.save().roundedRect(RAND, y, BREITE, h, 24).clip();
    doc.image(titelbild.data, RAND, y, { cover: [BREITE, h], align: "center", valign: "center" });
    doc.restore();
    y += h + 28;
  } else {
    y = 250;
  }
  // Höchstens drei Zeilen je Name, sonst läuft die Titelseite über.
  const titel = (text: string, groesse: number, st: Stil) => {
    let zeilen = umbrechen(text, BREITE, { ...st, groesse });
    while (zeilen.length > 3 && groesse > 10) zeilen = umbrechen(text, BREITE, { ...st, groesse: --groesse });
    for (const z of zeilen) { schreibe(z, RAND, y, { ...st, groesse }); y += groesse * 1.2; }
  };
  titel(f.marke, 20, { farbe: F.text2 });
  titel(f.modell, 34, { schnitt: "fett" });
  y += 16;
  karten([
    ...(f.kennzeichen ? [["Kennzeichen", f.kennzeichen] as [string, string]] : []),
    ...(f.baujahr ? [["Baujahr", String(f.baujahr)] as [string, string]] : []),
    ["Kilometerstand", kmText(f.kmStand)],
  ]);

  neueSeite();
  abschnitt("Datenblatt");
  daten([
    ["Marke", f.marke],
    ["Modell", f.modell],
    ["Kennzeichen", f.kennzeichen],
    ["Saison", saisonText(f.saisonVon, f.saisonBis)],
    ["KM-Stand", kmText(f.kmStand)],
    ["Baujahr", f.baujahr?.toString()],
    ["Erstzulassung", f.erstzulassung && datumText(f.erstzulassung)],
    ["Fahrgestellnr.", f.fin],
    ["Farbe", f.farbe],
    ["Zustand", f.zustand],
    ["Getriebe", f.getriebe && TEXTE.getriebe[f.getriebe]],
    ["Leistung (PS)", f.leistungPs != null ? `${zahlText(f.leistungPs)} PS` : null],
    ["Leistung (kW)", f.leistungPs != null ? `${zahlText(kwAusPs(f.leistungPs))} kW` : null],
    ["Hubraum", f.hubraumCcm != null ? `${zahlText(f.hubraumCcm)} ccm` : null],
    ["Zylinder", f.zylinder?.toString()],
    ["Kraftstoff", TEXTE.kraftstoff[f.kraftstoff]],
  ]);
  if (f.notizen) {
    y += 18;
    zwischentitel("Notizen");
    absatz(f.notizen);
  }

  abschnitt("Technik", 4 * 30);
  for (const p of pruefpunkte(f, heute)) {
    const farbe = p.ampel === "unbekannt" ? F.text2 : F[p.ampel];
    platz(30);
    doc.circle(RAND + 5, y + 10, 4.5).fill(farbe);
    schreibe(p.titel, RAND + 18, y + 3, { schnitt: "halb" });
    schreibe(p.hinweis, RAND + 148, y + 3, { farbe: F.text2 });
    doc.roundedRect(RAND + BREITE - 92, y, 92, 21, 10.5).lineWidth(1).stroke(farbe);
    const wort = TEXTE.ampel[p.ampel];
    stil({ groesse: 9, schnitt: "halb" });
    schreibe(wort, RAND + BREITE - 46 - doc.widthOfString(wort) / 2, y + 4.5, { groesse: 9, schnitt: "halb", farbe });
    y += 30;
  }

  const gruppe = (ueberschrift: string, paare: Paar[]) => {
    if (!paare.some((p) => p[1])) return;
    y += 14;
    zwischentitel(ueberschrift);
    daten(paare);
  };
  const datum = (d: string | null) => d && datumText(d);
  const km = (n: number | null) => (n != null ? kmText(n) : null);
  const bar = (n: number | null) => (n != null ? barText(n) : null);
  gruppe("Reifen", [
    ["Größe", f.reifenGroesse],
    ["Gemessen am", datum(f.druckGemessenAm)],
    ["Soll vorne", bar(f.druckSollVorne)],
    ["Ist vorne", bar(f.druckIstVorne)],
    ["Soll hinten", bar(f.druckSollHinten)],
    ["Ist hinten", bar(f.druckIstHinten)],
    ["Baujahr vorne", f.reifenBaujahrVorne?.toString()],
    ["Baujahr hinten", f.reifenBaujahrHinten?.toString()],
  ]);
  gruppe("Tank", [
    ["Tankvolumen", f.tankvolumenL != null ? `${zahlText(f.tankvolumenL, f.tankvolumenL % 1 ? 1 : 0)} l` : null],
    ["Tankstand", f.tankstandPct != null ? `${f.tankstandPct} %` : null],
  ]);
  gruppe("Motor", [
    ["Motorcode", f.motorcode],
    ["Baujahr Motor", f.motorBaujahr?.toString()],
    ["Laufleistung", km(f.motorKm)],
    ["Überholt am", datum(f.motorUeberholtAm)],
    ["Ölsorte", f.oelSorte],
    ["Ölwechsel am", datum(f.oelwechselAm)],
    ["Ölwechsel bei", km(f.oelwechselKm)],
    ["Intervall (km)", km(f.oelIntervallKm)],
    ["Intervall (Zeit)", f.oelIntervallMonate != null ? `${f.oelIntervallMonate} ${f.oelIntervallMonate === 1 ? "Monat" : "Monate"}` : null],
    ["HU fällig am", datum(f.huFaelligAm)],
  ]);

  const offen = offeneAufgaben(aufgaben);
  if (offen.length) {
    abschnitt("Offene Aufgaben");
    tabelle(
      [{ titel: "Aufgabe", breite: BREITE - 228 }, { titel: "Bereich", breite: 84 }, { titel: "Priorität", breite: 68 }, { titel: "Fällig am", breite: 76, rechts: true }],
      offen.map((a) => [{ text: a.titel, zusatz: a.beschreibung }, TEXTE.bereich[a.bereich], TEXTE.prioritaet[a.prioritaet], a.faelligAm ? datumText(a.faelligAm) : ""]),
    );
  }
  const erledigt = aufgaben.filter((a) => a.erledigtAm).sort((a, b) => b.erledigtAm!.localeCompare(a.erledigtAm!));
  if (erledigt.length) {
    abschnitt("Erledigte Arbeiten");
    tabelle(
      [{ titel: "Erledigt am", breite: 80 }, { titel: "Arbeit", breite: BREITE - 164 }, { titel: "Bereich", breite: 84 }],
      erledigt.map((a) => [datumText(a.erledigtAm!), { text: a.titel, zusatz: a.beschreibung }, TEXTE.bereich[a.bereich]]),
    );
  }

  if (tankungen.length) {
    abschnitt("Tankprotokoll", 150);
    const schnitt = durchschnittsverbrauch(tankungen);
    karten([
      ...(schnitt != null ? [["Durchschnitt je 100 km", `${zahlText(schnitt, 1)} l`] as [string, string]] : []),
      ["Getankt", `${zahlText(tankungen.reduce((a, t) => a + t.liter, 0))} l`],
      ["Ausgegeben", euroText(tankungen.reduce((a, t) => a + t.betragCent, 0))],
    ]);
    y += 10;
    const verbrauch = verbrauchJeTankung(tankungen);
    tabelle(
      [
        { titel: "Datum", breite: 72 }, { titel: "KM-Stand", breite: 66, rechts: true }, { titel: "Liter", breite: 52, rechts: true },
        { titel: "Betrag", breite: 72, rechts: true }, { titel: "l/100 km", breite: 54, rechts: true }, { titel: "Tankstelle", breite: BREITE - 316 },
      ],
      [...tankungen].sort((a, b) => b.datum.localeCompare(a.datum) || b.kmStand - a.kmStand).map((t) => [
        datumText(t.datum), kmText(t.kmStand), zahlText(t.liter, 1), euroText(t.betragCent),
        verbrauch.has(t.id) ? zahlText(verbrauch.get(t.id)!, 1) : "",
        { text: t.tankstelle ?? "", zusatz: [t.vollgetankt ? null : "Teilbetankung", t.notiz].filter(Boolean).join(". ") },
      ]),
    );
  }

  const jahre = [...new Set([...kosten, ...tankungen].map((e) => +e.datum.slice(0, 4)))].sort((a, b) => a - b);
  if (jahre.length) {
    // Höchstens vier Jahresspalten, Älteres wird zusammengefasst.
    const neu = jahre.slice(-4), alt = jahre.slice(0, -4);
    const je = neu.map((j) => kostenUebersicht(kosten, tankungen, j));
    if (alt.length) {
      const frueher = alt.map((j) => kostenUebersicht(kosten, tankungen, j));
      const jeArt = {} as Record<Kostenart, number>;
      for (const u of frueher) for (const [a, c] of Object.entries(u.jeArt)) jeArt[a as Kostenart] = (jeArt[a as Kostenart] ?? 0) + c;
      je.unshift({ summe: frueher.reduce((a, u) => a + u.summe, 0), jeArt, jeMonat: [] });
    }
    const gesamt = kostenUebersicht(kosten, tankungen);
    const spalten = [...(alt.length ? ["Früher"] : []), ...neu.map(String), "Gesamt"];
    const b = Math.min(78, (BREITE - 68) / spalten.length);
    abschnitt("Kosten", 160);
    const zeile = (titel: string, werte: (number | undefined)[]): Zelle[] => [titel, ...werte.map((c) => (c ? euroText(c) : "–"))];
    tabelle(
      [{ titel: "Art", breite: BREITE - b * spalten.length }, ...spalten.map((titel) => ({ titel, breite: b, rechts: true }))],
      [
        ...(Object.keys(gesamt.jeArt) as Kostenart[]).sort((a, z) => gesamt.jeArt[z]! - gesamt.jeArt[a]!)
          .map((art) => zeile(TEXTE.kosten[art], [...je, gesamt].map((u) => u.jeArt[art]))),
        zeile("Summe", [...je, gesamt].map((u) => u.summe)),
      ],
    );
  }

  if (termine.length) {
    abschnitt("Termine");
    tabelle(
      [{ titel: "Datum", breite: 76 }, { titel: "Termin", breite: BREITE - 264 }, { titel: "Art", breite: 110 }, { titel: "Stand", breite: 78 }],
      [...termine].sort((a, b) => b.datum.localeCompare(a.datum)).map((t) => [
        { text: datumText(t.datum), zusatz: t.uhrzeit && `${t.uhrzeit} Uhr` },
        { text: t.titel, zusatz: [t.ort, t.notiz].filter(Boolean).join("\n") },
        TEXTE.termin[t.art],
        t.erledigt ? "Erledigt" : t.datum < heute ? { text: "Überfällig", farbe: F.faellig } : "Geplant",
      ]),
    );
  }

  if (dokumente.length) {
    abschnitt("Dokumente");
    tabelle(
      [{ titel: "Dokument", breite: BREITE - 186 }, { titel: "Art", breite: 100 }, { titel: "Hinzugefügt", breite: 86, rechts: true }],
      dokumente.map((d) => [{ text: d.titel, zusatz: d.dateiname }, TEXTE.dokument[d.art], datumText(tagInBerlin(new Date(d.erstelltAm)))]),
    );
  }

  const fotos = weitere.filter((b) => b != null);
  const feld = (UNTEN - RAND - 36 - 14) / 2;
  fotos.forEach((foto, i) => {
    if (i % 2 === 0) {
      neueSeite();
      abschnitt("Bilder", 0);
    }
    const { width, height } = foto.info;
    const faktor = Math.min(BREITE / width, feld / height);
    const b = width * faktor, h = height * faktor, x = RAND + (BREITE - b) / 2;
    doc.save().roundedRect(x, y, b, h, 14).clip();
    doc.image(foto.data, x, y, { width: b, height: h });
    doc.restore();
    y += h + 14;
  });

  const { count } = doc.bufferedPageRange();
  const fahrzeugZeile = [name, f.kennzeichen].filter(Boolean).join(" · ").replace(/\s+/g, " ");
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i);
    const st: Stil = { groesse: 8, farbe: F.text2 };
    const zeilen = umbrechen(fahrzeugZeile, 270, st);
    const yy = SEITE.h - 40;
    doc.moveTo(RAND, yy - 10).lineTo(RAND + BREITE, yy - 10).lineWidth(0.6).stroke(F.linie);
    schreibe(zeilen.length > 1 ? `${zeilen[0]} …` : zeilen[0]!, RAND, yy, st);
    schreibe(`Stand ${datumText(heute)}`, RAND + 300, yy, st);
    schreibe(`Seite ${i + 1} von ${count}`, RAND, yy, st, BREITE, true);
    // Unter der Fußzeile ist Platz, darum überlappt der Hinweis keinen Inhalt.
    if (ersetzt) schreibe(HINWEIS, RAND, yy + 14, { groesse: 8 });
  }

  doc.end();
  return fertig;
}
