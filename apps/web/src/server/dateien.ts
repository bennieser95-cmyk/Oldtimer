import sharp from "sharp";
import { bildMerken } from "./cache.ts";
import { Fehler } from "./http.ts";
import { BREITEN, bildSchluessel, speichern } from "./speicher.ts";

/** Erkennt den Typ am Inhalt. Name und MIME-Typ des Absenders zählen nicht. */
export function dateityp(b: Buffer): string | null {
  if (b.subarray(0, 1024).includes("%PDF-")) return "application/pdf";
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("latin1", 4, 8) === "ftyp") {
    const marken = b.toString("latin1", 8, Math.min(b.readUInt32BE(0), 64));
    if (marken.includes("avif")) return "image/avif";
    if (/hei[cxms]|hev[cxms]|mif1|msf1/.test(marken)) return "image/heic";
  }
  return null;
}

/** Prüft ein Foto, dreht es richtig, entfernt GPS und alle anderen Metadaten und legt die drei Breiten ab. */
export async function bildAblegen(inhalt: Buffer, nutzerId: string, id: string) {
  const typ = dateityp(inhalt);
  const falsch = (meldung: string) => new Fehler(415, meldung, { datei: meldung });
  if (typ === "image/heic") throw falsch("HEIC-Fotos kann der Server nicht lesen. Bitte das Bild als JPEG hochladen.");
  if (!typ || typ === "application/pdf") throw falsch("Das ist kein unterstütztes Bild. Erlaubt sind JPEG, PNG, WebP und AVIF.");
  let roh;
  try {
    // Ohne keepMetadata() schreibt sharp keine Metadaten; Farben rechnet es nach sRGB um.
    roh = await sharp(inhalt, { limitInputPixels: 120_000_000, failOn: "error" })
      .autoOrient()
      .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
      .toColourspace("srgb")
      .raw()
      .toBuffer({ resolveWithObject: true });
  } catch {
    throw falsch("Das Bild ist beschädigt oder zu groß.");
  }
  const { width, height, channels } = roh.info;
  await Promise.all(BREITEN.map(async (breite) => {
    const schluessel = bildSchluessel(nutzerId, id, breite);
    const fertig = await sharp(roh.data, { raw: { width, height, channels } }).resize({ width: breite, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    await speichern(schluessel, fertig);
    bildMerken(schluessel, fertig); // gleich nach dem Hochladen wird es angesehen
  }));
  return { breite: width, hoehe: height };
}
