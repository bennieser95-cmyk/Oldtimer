import { DOKUMENT_MIMES, dokumentSchema, MAX_DOKUMENT_BYTES } from "@oldtimer/shared";
import { db } from "@/server/db/index.ts";
import { dokument } from "@/server/db/schema.ts";
import { dateityp } from "@/server/dateien.ts";
import { liste } from "@/server/eintraege.ts";
import { fahrzeugLaden } from "@/server/fahrzeuge.ts";
import { dateiLesen, Fehler, json, pruefen, route } from "@/server/http.ts";
import { neuesErlaubt } from "@/server/stufe.ts";
import { dokumentSchluessel, entfernen, speichern } from "@/server/speicher.ts";

export { OPTIONS } from "@/server/http.ts";

const alle = liste("dokumente");
export const GET = (req: Request) => alle(req, { params: Promise.resolve({ ressource: "dokumente" }) });

export const POST = route(async ({ req, nutzerId }) => {
  const { inhalt, name, felder } = await dateiLesen(req, MAX_DOKUMENT_BYTES);
  const e = pruefen(dokumentSchema, felder);
  await fahrzeugLaden(nutzerId, e.fahrzeugId);
  await neuesErlaubt(nutzerId, e.fahrzeugId);
  const mime = dateityp(inhalt);
  if (!mime || !(DOKUMENT_MIMES as readonly string[]).includes(mime)) {
    const meldung = "Dieser Dateityp geht nicht. Erlaubt sind PDF, JPEG, PNG und WebP.";
    throw new Fehler(415, meldung, { datei: meldung });
  }
  const id = crypto.randomUUID();
  const schluessel = dokumentSchluessel(nutzerId, id);
  try {
    await speichern(schluessel, inhalt);
    const [neu] = await db.insert(dokument).values({
      ...e, id, mime, groesse: inhalt.length,
      dateiname: name.replace(/[\p{Cc}/\\]/gu, "").slice(-200) || "Dokument",
    }).returning();
    return json(neu, 201);
  } catch (fehler) {
    await entfernen([schluessel]);
    throw fehler;
  }
});
