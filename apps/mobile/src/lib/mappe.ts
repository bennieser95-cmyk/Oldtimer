/** Dateien vom Server holen und öffnen (Dokumente, Fahrzeugmappe) und Dateien zum Hochladen verpacken. */
import { Platform } from "react-native";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { ApiFehler, FRIST, mitFrist, type Datei, type Fahrzeug } from "@oldtimer/shared";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { api } from "./auth";

const WEB = Platform.OS === "web";
const ORDNER = "dateien";
const UTI: Record<string, string> = { "application/pdf": "com.adobe.pdf", "image/jpeg": "public.jpeg", "image/png": "public.png", "image/webp": "org.webmproject.webp", "application/zip": "public.zip-archive" };
const ENDUNG: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/zip": "zip" };
const UMLAUT: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", Ä: "Ae", Ö: "Oe", Ü: "Ue", ß: "ss" };

/** Name ohne Umlaute und Sonderzeichen, mit passender Endung. */
function sauber(name: string, mime: string) {
  const roh = name.replace(/\.(pdf|jpe?g|png|webp|heic|heif|zip)$/i, "").replace(/[äöüÄÖÜß]/g, (z) => UMLAUT[z]!);
  return `${roh.replace(/[^A-Za-z0-9 _-]+/g, "_").trim().slice(0, 80) || "Datei"}.${ENDUNG[mime] ?? "bin"}`;
}

/**
 * Datei zum Hochladen. Das `fetch` von Expo versteht `{ uri }` nicht, es braucht `bytes()`;
 * der Browser braucht ein echtes File.
 */
export async function alsDatei(uri: string, name: string, mime: string): Promise<Datei> {
  const dateiname = sauber(name, mime).replace(/ /g, "_"); // Expo verschickt Leerzeichen als %20
  if (WEB) return new globalThis.File([await (await fetch(uri)).blob()], dateiname, { type: mime });
  const datei = new File(uri);
  return { name: dateiname, type: mime, bytes: () => datei.bytes() };
}

const NICHT_GELADEN = "Die Datei konnte nicht geladen werden. Bitte Verbindung prüfen und noch einmal versuchen.";

/** Lädt mit Anmeldung in den Zwischenspeicher und zeigt den Teilen-Dialog, im Browser ein neuer Tab (ZIP: Download). Wirft ApiFehler. */
export async function dateiOeffnen(url: string, ablage: string, name: string, mime: string) {
  if (WEB) {
    // Das Fenster muss noch im Klick aufgehen, sonst blockt der Browser es.
    const zip = mime === "application/zip";
    const fenster = zip ? null : window.open("", "_blank");
    try {
      // Die Frist gilt auch für das Lesen des Inhalts.
      const inhalt = await mitFrist(FRIST.lang, async (signal) => {
        const r = await fetch(url, { credentials: "include", signal });
        if (!r.ok) throw new Error(String(r.status));
        return r.blob();
      });
      const adresse = URL.createObjectURL(inhalt);
      if (fenster) fenster.location.href = adresse;
      else if (zip) Object.assign(document.createElement("a"), { href: adresse, download: sauber(name, mime) }).click();
      else window.location.assign(adresse);
    } catch (e) {
      fenster?.close();
      throw e instanceof ApiFehler ? e : new ApiFehler(0, NICHT_GELADEN);
    }
    return;
  }
  let uri: string;
  try {
    const ordner = new Directory(Paths.cache, ORDNER, ablage);
    ordner.create({ intermediates: true, idempotent: true });
    const ziel = new File(ordner, sauber(name, mime));
    uri = (await mitFrist(FRIST.lang, (signal) => File.downloadFileAsync(url, ziel, { headers: api.kopf(), idempotent: true, signal }))).uri;
  } catch (e) {
    throw e instanceof ApiFehler ? e : new ApiFehler(0, NICHT_GELADEN);
  }
  if (!(await Sharing.isAvailableAsync())) throw new ApiFehler(0, "Auf diesem Gerät kann die Datei nicht geöffnet werden.");
  await Sharing.shareAsync(uri, { mimeType: mime, UTI: UTI[mime], dialogTitle: name });
}

/** Beim Abmelden: heruntergeladene Dateien wegwerfen. */
export function dateienLeeren() {
  if (WEB) return;
  try {
    const ordner = new Directory(Paths.cache, ORDNER);
    if (ordner.exists) ordner.delete();
  } catch {
    // Zwischenspeicher, das System räumt ihn auch selbst.
  }
}

/**
 * Fahrzeugmappe als PDF laden und teilen. Läuft, bis der Dialog zu ist (für `laedt`),
 * meldet Fehler selbst als Hinweis und wirft nicht.
 */
export async function mappeOeffnen(fahrzeug: Fahrzeug): Promise<void> {
  hinweis("Fahrzeugmappe wird erstellt …");
  try {
    await dateiOeffnen(api.mappeUrl(fahrzeug.id), fahrzeug.id, `Fahrzeugmappe ${fahrzeug.marke} ${fahrzeug.modell}`, "application/pdf");
  } catch (e) {
    hinweis(fehlerText(e), "fehler");
  }
}
