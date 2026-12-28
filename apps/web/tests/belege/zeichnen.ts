import type { Beleg } from "@oldtimer/shared";
import sharp from "sharp";

/** „links | rechts“ setzt den zweiten Teil rechtsbündig. „#“ am Anfang: groß und fett. */
export type Muster = {
  name: string;
  zeilen: string[];
  soll: Beleg;
  breite?: number;
  schrift?: string;
  groesse?: number;
  stoerung?: { schraeg?: number; unscharf?: number; dunkel?: number; rauschen?: number; klein?: number; knitter?: number; kontrast?: number; schatten?: number; rand?: number };
};

const xml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Erzeugt den Beleg als JPEG. Alle Firmen sind erfunden. Gleiche Eingabe, gleiches Bild. */
export async function zeichnen({ zeilen, breite = 900, schrift = "Arial", groesse = 30, stoerung = {} }: Muster): Promise<Buffer> {
  const hoch = groesse * 1.7;
  const teile = zeilen.map((z, i) => {
    const gross = z.startsWith("#");
    const [links, rechts] = (gross ? z.slice(1) : z).split("|").map((t) => t.trim());
    const stil = `y="${60 + i * hoch}" font-size="${gross ? groesse * 1.3 : groesse}"${gross ? ' font-weight="bold"' : ""}`;
    return `<text x="45" ${stil}>${xml(links)}</text>${rechts ? `<text x="${breite - 45}" text-anchor="end" ${stil}>${xml(rechts)}</text>` : ""}`;
  });
  const hoehe = Math.round(90 + zeilen.length * hoch);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${breite}" height="${hoehe}" font-family="${schrift}" fill="#1a1a1a"><rect width="100%" height="100%" fill="#fbfaf6"/>${teile.join("")}</svg>`;
  let bild = sharp(Buffer.from(svg)).removeAlpha().toColourspace("srgb");
  const s = stoerung;
  const roh = await bild.raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = roh.info;
  let daten = roh.data;
  if (s.knitter || s.rauschen) {
    const neu = Buffer.alloc(daten.length, 250);
    let zufall = 1;
    const wuerfel = () => (zufall = (zufall * 48271) % 2147483647) / 2147483647;
    const k = s.knitter ?? 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const qx = Math.min(width - 1, Math.max(0, Math.round(x + k * Math.sin(y / 37))));
      const qy = Math.min(height - 1, Math.max(0, Math.round(y + k * Math.sin(x / 53))));
      // Knitterfalten: schräge Schatten.
      const falte = k ? 1 - 0.3 * Math.max(0, Math.sin((x + 2 * y) / 90)) ** 4 : 1;
      const stoer = s.rauschen ? (wuerfel() - 0.5) * 2 * s.rauschen : 0;
      for (let c = 0; c < channels; c++) neu[(y * width + x) * channels + c] = Math.min(255, Math.max(0, daten[(qy * width + qx) * channels + c] * falte + stoer));
    }
    daten = neu;
  }
  bild = sharp(daten, { raw: { width, height, channels } });
  if (s.kontrast) bild = bild.linear(s.kontrast, 200 * (1 - s.kontrast));
  if (s.dunkel) bild = bild.linear(s.dunkel, 0);
  let puffer = await bild.png().toBuffer();
  if (s.schraeg) puffer = await sharp(puffer).rotate(s.schraeg, { background: "#777777" }).png().toBuffer();
  // Untergrund um den Beleg, wie auf einem Foto vom Tisch.
  if (s.rand) puffer = await sharp(puffer).extend({ top: s.rand, bottom: s.rand, left: s.rand, right: s.rand, background: "#6b5a48" }).png().toBuffer();
  if (s.schatten) {
    const { width: w, height: h } = await sharp(puffer).metadata();
    const dunkel = Math.round(255 * (1 - s.schatten));
    const verlauf = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0.3" stop-color="#fff"/><stop offset="0.75" stop-color="rgb(${dunkel},${dunkel},${dunkel})"/></linearGradient><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
    puffer = await sharp(puffer).composite([{ input: verlauf, blend: "multiply" }]).png().toBuffer();
  }
  if (s.klein) puffer = await sharp(puffer).resize({ width: s.klein }).png().toBuffer();
  if (s.unscharf) puffer = await sharp(puffer).blur(s.unscharf).png().toBuffer();
  return sharp(puffer).jpeg({ quality: 85 }).toBuffer();
}

/** Zufallszahlen mit festem Startwert: Jeder Satz ist wiederholbar. */
export function zufall(startwert: number) {
  let z = startwert % 2147483647 || 1;
  const n = () => (z = (z * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 10; i++) n();
  const ganz = (von: number, bis: number) => von + Math.floor(n() * (bis - von + 1));
  return { n, ganz, aus: <T>(werte: T[]) => werte[ganz(0, werte.length - 1)] };
}
export type Zufall = ReturnType<typeof zufall>;

/** Übliche Fotofehler, ein bis drei je Beleg. */
export function fotofehler(z: Zufall): NonNullable<Muster["stoerung"]> {
  const s: NonNullable<Muster["stoerung"]> = {};
  const arten = [
    () => (s.schraeg = z.aus([-1, 1]) * (1 + z.n() * 4)),
    () => (s.unscharf = 0.5 + z.n() * 0.8),
    () => (s.schatten = 0.3 + z.n() * 0.3),
    () => (s.rauschen = 20 + z.n() * 40),
    () => (s.kontrast = 0.25 + z.n() * 0.4),
    () => (s.rand = z.ganz(60, 220)),
  ];
  for (let i = z.ganz(1, 3); i > 0; i--) z.aus(arten)();
  return s;
}
export const komma = (x: number, stellen = 2) => x.toFixed(stellen).replace(".", ",");
