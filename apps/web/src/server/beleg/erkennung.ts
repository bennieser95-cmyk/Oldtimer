import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { createWorker, OEM, PSM, type Worker } from "tesseract.js";
import type { Beleg } from "@oldtimer/shared";
import { abgleichen, auswerten, type Zeile } from "./auswertung.ts";

export const MAX_OFFEN = 4;
export const FRIST_MS = 30_000;

export class Ausgelastet extends Error {}
export class Zeitgrenze extends Error {}
export class BildUnlesbar extends Error {}

/**
 * Ordner der Sprachdatei. Kein require.resolve: Das schreibt der Bundler von Next um.
 * Gesucht wird ab dem Arbeitsordner aufwärts, weil pnpm die Pakete nach oben legt.
 */
function sprachordner() {
  for (let ordner = /* turbopackIgnore: true */ process.cwd(); ; ordner = path.dirname(ordner)) {
    const ziel = path.join(/* turbopackIgnore: true */ ordner, "node_modules", "@tesseract.js-data", "deu", "4.0.0_best_int");
    if (existsSync(ziel)) return ziel;
    if (path.dirname(ordner) === ordner) throw new Error("Sprachdatei für die Belegerkennung fehlt.");
  }
}

let worker: Promise<Worker> | null = null;
let schlange: Promise<unknown> = Promise.resolve();
let offen = 0;

async function starten() {
  const w = await createWorker("deu", OEM.LSTM_ONLY, {
    langPath: sprachordner(),
    cacheMethod: "none", // nichts auf die Platte schreiben
    errorHandler: () => {}, // ohne ihn wirft tesseract.js außerhalb jeder Zusage und beendet den Server
  });
  // Ein Block: So bleiben Beschriftung links und Betrag rechts in einer Zeile.
  await w.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK, user_defined_dpi: "300" });
  // Ohne Zuhörer beendet ein Absturz des Threads den ganzen Prozess.
  (w as unknown as { worker?: { on(e: string, f: () => void): void } }).worker?.on("error", () => { worker = null; });
  return w;
}

/**
 * Sucht das Papier auf dem Untergrund: die größte zusammenhängende helle Fläche (Schwelle nach Otsu, auf einem kleinen Bild).
 * Gibt den Ausschnitt als Anteil von Breite und Höhe zurück, mit Rand, damit nichts angeschnitten wird.
 */
async function papier(bild: Buffer) {
  const { data, info: { width: b, height: h } } = await sharp(bild).resize({ width: 300, height: 600, fit: "inside" }).blur(1.5).toColourspace("b-w").raw().toBuffer({ resolveWithObject: true });
  const anzahl = new Uint32Array(256);
  let summe = 0;
  for (const v of data) { anzahl[v]++; summe += v; }
  let schwelle = 0, beste = 0;
  for (let s = 0, n = 0, dunkel = 0; s < 255; s++) {
    n += anzahl[s];
    dunkel += s * anzahl[s];
    if (!n || n === data.length) continue;
    const abstand = n * (data.length - n) * (dunkel / n - (summe - dunkel) / (data.length - n)) ** 2;
    if (abstand > beste) { beste = abstand; schwelle = s; }
  }
  const gesehen = new Uint8Array(data.length);
  let groesste = { n: 0, l: 0, r: b - 1, o: 0, u: h - 1 };
  for (let start = 0; start < data.length; start++) {
    if (gesehen[start] || data[start] <= schwelle) continue;
    const f = { n: 0, l: b, r: 0, o: h, u: 0 };
    const stapel = [start];
    gesehen[start] = 1;
    while (stapel.length) {
      const p = stapel.pop()!, x = p % b, y = (p - x) / b;
      f.n++;
      f.l = Math.min(f.l, x); f.r = Math.max(f.r, x); f.o = Math.min(f.o, y); f.u = Math.max(f.u, y);
      for (const q of [x > 0 ? p - 1 : -1, x < b - 1 ? p + 1 : -1, p - b, p + b])
        if (q >= 0 && q < data.length && !gesehen[q] && data[q] > schwelle) { gesehen[q] = 1; stapel.push(q); }
    }
    if (f.n > groesste.n) groesste = f;
  }
  const { n, l, r, o, u } = groesste;
  // Zu klein oder zerfranst: Das ist kein Blatt Papier. Dann das ganze Bild.
  if (n < data.length * 0.06 || n < (r - l + 1) * (u - o + 1) * 0.6) return { l: 0, o: 0, b: 1, h: 1 };
  const x = Math.max(0, l - 3), y = Math.max(0, o - 3);
  return { l: x / b, o: y / h, b: (Math.min(b, r + 4) - x) / b, h: (Math.min(h, u + 4) - y) / h };
}

/**
 * Grau, zugeschnitten und auf lesbare Größe gebracht, Schatten und blasses Papier ausgeglichen (jeder Punkt im Verhältnis
 * zum Untergrund um ihn), dann der Text nach Schwarz und das körnige Papier nach Weiß.
 * „kraeftig“ glättet nicht und zieht auch dünne, blasse Schrift nach Schwarz, die neben fetter sonst verschwindet.
 */
async function aufbereiten(bild: Buffer, kraeftig: boolean, breite = 1800) {
  try {
    const voll = await sharp(bild, { limitInputPixels: 120_000_000, failOn: "error" })
      .autoOrient()
      .flatten({ background: "#fff" })
      .grayscale()
      .resize({ width: 3000, height: 6000, fit: "inside", withoutEnlargement: true })
      .toColourspace("b-w")
      .png({ compressionLevel: 1 })
      .toBuffer({ resolveWithObject: true });
    const { width, height } = voll.info;
    const a = await papier(voll.data);
    const left = Math.floor(a.l * width), top = Math.floor(a.o * height);
    const { data, info } = await sharp(voll.data)
      .extract({ left, top, width: Math.min(width - left, Math.ceil(a.b * width)), height: Math.min(height - top, Math.ceil(a.h * height)) })
      .resize({ width: breite, height: breite * 2, fit: "inside" })
      .toColourspace("b-w")
      .raw()
      .toBuffer({ resolveWithObject: true });
    const roh = { raw: { width: info.width, height: info.height, channels: 1 as const } };
    const grund = await sharp(data, roh).blur(25).toColourspace("b-w").raw().toBuffer();
    for (let i = 0; i < data.length; i++) data[i] = Math.min(255, (data[i] * 240) / Math.max(1, grund[i]));
    const glatt = kraeftig ? data : await sharp(data, roh).median(3).toColourspace("b-w").raw().toBuffer();
    let schwarz = 0, weiss = 228;
    if (kraeftig) schwarz = 165;
    else {
      const haeufig = new Uint32Array(256);
      for (const v of glatt) haeufig[v]++;
      for (let n = 0; schwarz < 225 && (n += haeufig[schwarz]) < glatt.length / 100; schwarz++);
      weiss = schwarz + (240 - schwarz) * 0.8;
    }
    for (let i = 0; i < glatt.length; i++) glatt[i] = Math.max(0, Math.min(255, ((glatt[i] - schwarz) * 255) / (weiss - schwarz)));
    return await sharp(glatt, roh).png({ compressionLevel: 1 }).toBuffer();
  } catch {
    throw new BildUnlesbar();
  }
}

async function durchgang(w: Worker, png: Buffer): Promise<Zeile[]> {
  const { data } = await w.recognize(png, { rotateAuto: true }, { blocks: true });
  return (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.map((l) => l.words.map((w) => ({ text: w.text, sicher: w.confidence })))));
}

/** Erst mit Glättung gegen Rauschen. Fehlt etwas, noch bis zu zweimal kräftig (feine Schrift) in anderer Größe und alles abgleichen. */
async function einLauf(bild: Buffer): Promise<Beleg> {
  const png = await aufbereiten(bild, false);
  const meiner = (worker ??= starten());
  let uhr: NodeJS.Timeout | undefined;
  const arbeit = async () => {
    const w = await meiner;
    const lesungen = [auswerten(await durchgang(w, png))];
    for (const breite of [1800, 1300]) {
      const b = abgleichen(...lesungen);
      if (b.datum && b.betragCent && b.art && (b.art !== "tankung" || b.liter)) break;
      lesungen.push(auswerten(await durchgang(w, await aufbereiten(bild, true, breite))));
    }
    return abgleichen(...lesungen);
  };
  try {
    return await Promise.race([
      arbeit(),
      new Promise<never>((_, ab) => { uhr = setTimeout(() => ab(new Zeitgrenze()), FRIST_MS); }),
    ]);
  } catch (e) {
    // Hängt oder stirbt er, bekommt die nächste Anfrage einen neuen.
    worker = null;
    meiner.then((w) => w.terminate()).catch(() => {});
    throw e;
  } finally {
    clearTimeout(uhr);
  }
}

/** Ein Bild nach dem anderen. shortcut: ein Worker je Prozess; bei mehr Last ein Pool oder eigener Dienst. */
export function erkennen(bild: Buffer): Promise<Beleg> {
  if (offen >= MAX_OFFEN) return Promise.reject(new Ausgelastet());
  offen++;
  const lauf = schlange.then(() => einLauf(bild)).finally(() => { offen--; });
  schlange = lauf.catch(() => {});
  return lauf;
}

export const beenden = async () => {
  const w = worker;
  worker = null;
  await (await w)?.terminate();
};
