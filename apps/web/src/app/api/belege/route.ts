import { MAX_BILD_BYTES } from "@oldtimer/shared";
import { Ausgelastet, BildUnlesbar, erkennen, Zeitgrenze } from "@/server/beleg/erkennung.ts";
import { dateityp } from "@/server/dateien.ts";
import { dateiLesen, Fehler, json, route } from "@/server/http.ts";

export { OPTIONS } from "@/server/http.ts";

const fehler = (status: number, meldung: string) => new Fehler(status, meldung, { datei: meldung });

/** Liest einen Beleg. Es wird nichts gespeichert. */
export const POST = route(async ({ req }) => {
  const { inhalt } = await dateiLesen(req, MAX_BILD_BYTES);
  const typ = dateityp(inhalt);
  if (typ === "application/pdf") throw fehler(415, "PDF-Dateien kann der Server nicht lesen. Bitte den Beleg fotografieren oder als JPEG hochladen.");
  if (typ === "image/heic") throw fehler(415, "HEIC-Fotos kann der Server nicht lesen. Bitte das Bild als JPEG hochladen.");
  if (typ !== "image/jpeg" && typ !== "image/png" && typ !== "image/webp") throw fehler(415, "Das ist kein unterstütztes Bild. Erlaubt sind JPEG, PNG und WebP.");
  try {
    return json(await erkennen(inhalt));
  } catch (e) {
    if (e instanceof BildUnlesbar) throw fehler(415, "Das Bild ist beschädigt oder zu groß.");
    if (e instanceof Ausgelastet) throw fehler(503, "Gerade werden schon mehrere Belege gelesen. Bitte gleich noch einmal versuchen.");
    if (e instanceof Zeitgrenze) throw fehler(503, "Das Lesen hat zu lange gedauert. Bitte noch einmal versuchen.");
    throw e;
  }
});
