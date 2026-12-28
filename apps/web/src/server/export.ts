import { Readable } from "node:stream";
import { asc, eq, getTableColumns, inArray } from "drizzle-orm";
import { ZipFile } from "yazl";
import { db } from "./db/index.ts";
import { aufgabe, bild, dokument, fahrzeug, kosten, stufe, tankung, termin, user } from "./db/schema.ts";
import { fahrzeugeLaden } from "./fahrzeuge.ts";
import { fahrzeugMappe } from "./mappe/fahrzeug-mappe.ts";
import { bildSchluessel, dokumentSchluessel, lesestrom, schluesselListe } from "./speicher.ts";

const LIESMICH = `Deine Daten aus Oldtimer Garage

Tabellen (CSV, öffnen sich in Excel)
  konto, stufe, fahrzeuge, aufgaben, tankungen, termine, kosten, dokumente, bilder
  Zeichensatz UTF-8, Trennzeichen Semikolon, Dezimalkomma.
  Spalten, die auf „Cent“ enden, enthalten Beträge in Cent.
  Zeitstempel sind in UTC.
  Die Spalte „fahrzeugId“ verweist auf „id“ in fahrzeuge.csv.
  Die Spalte „pfad“ nennt die Datei in diesem ZIP.

Schutz vor Formeln
  Beginnt ein Text mit = + - oder @, steht in der CSV ein ' davor, damit Excel
  ihn nicht als Formel ausführt. Ohne dieses erste ' ist es dein Originaltext.

Je Fahrzeug ein Ordner
  Fotos             in der Reihenfolge der App, das erste ist das Titelbild
  Dokumente         unverändert, wie hochgeladen
  Fahrzeugmappe.pdf

FEHLENDE-DATEIEN.txt gibt es nur, wenn Dateien auf dem Server nicht zu finden waren.
`;

/** Text, den Excel als Formel läse, bekommt ein ' davor. Auch '= und so weiter, sonst wäre der Weg zurück nicht eindeutig. */
const FORMEL = /^'*[=+\-@\t\r]/;

function zelle(w: unknown): string {
  if (w == null) return "";
  if (typeof w === "boolean") return w ? "ja" : "nein";
  if (w instanceof Date) return w.toISOString();
  if (typeof w === "number") return String(w).replace(".", ",");
  const t = FORMEL.test(String(w)) ? `'${w}` : String(w);
  return /[";\r\n\t]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
}

/** Die Spalten kommen aus der Tabelle, neue sind also von selbst dabei. */
function csv(spalten: object, zeilen: Record<string, unknown>[], zusatz: string[] = []) {
  const namen = [...Object.keys(spalten), ...zusatz];
  return Buffer.from("\ufeff" + [namen, ...zeilen.map((z) => namen.map((n) => z[n]))].map((z) => z.map(zelle).join(";") + "\r\n").join(""));
}

const RESERVIERT = /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i;

/** Ein Datei- oder Ordnername, den auch Windows annimmt. Keine Schrägstriche, also auch kein „../“. */
function sicher(name: string, laenge: number) {
  const s = [...name.toWellFormed().normalize("NFC").replace(/[\\/:*?"<>|\p{C}]/gu, "_").replace(/\s+/g, " ").replace(/^[ .]+/, "")]
    .slice(0, laenge).join("").replace(/[ .]+$/, "");
  return RESERVIERT.test(s) ? `_${s}` : s;
}

/** Vergibt Namen, die sich auch ohne Groß- und Kleinschreibung unterscheiden: „a.pdf“, „a (2).pdf“. */
function eindeutig() {
  const vergeben = new Set<string>();
  return (stamm: string, endung = "") => {
    let name = stamm + endung;
    for (let n = 2; vergeben.has(name.toUpperCase()); n++) name = `${stamm} (${n})${endung}`;
    vergeben.add(name.toUpperCase());
    return name;
  };
}

const ENDUNGEN: Record<string, RegExp> = { "application/pdf": /\.pdf$/i, "image/jpeg": /\.jpe?g$/i, "image/png": /\.png$/i, "image/webp": /\.webp$/i };
const ERSATZ: Record<string, string> = { "application/pdf": ".pdf", "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

/** Originalname, nur wenn nötig mit der Endung, die zum Inhalt passt. */
function teilen(dateiname: string, mime: string): [string, string] {
  const passt = ENDUNGEN[mime]?.exec(dateiname)?.[0];
  const stamm = sicher(passt ? dateiname.slice(0, -passt.length) : dateiname, 80) || "Dokument";
  return [stamm, passt ?? ERSATZ[mime] ?? ""];
}

/** Alle Daten des Nutzers als ZIP-Strom. Dateien und Mappen entstehen nacheinander, während gesendet wird. */
export async function exportErzeugen(nutzerId: string, abbruch: AbortSignal): Promise<Readable> {
  const meine = db.select({ id: fahrzeug.id }).from(fahrzeug).where(eq(fahrzeug.nutzerId, nutzerId));
  const zu = <T extends typeof aufgabe | typeof tankung | typeof termin | typeof kosten | typeof dokument>(t: T) =>
    db.select().from(t as typeof aufgabe).where(inArray(t.fahrzeugId, meine)).orderBy(asc(t.erstelltAm), asc(t.id));
  const [konto, stufen, autos, fahrzeuge, aufgaben, tankungen, termine, kostenListe, dokumente, bilder, dateien] = await Promise.all([
    db.select().from(user).where(eq(user.id, nutzerId)),
    db.select().from(stufe).where(eq(stufe.nutzerId, nutzerId)),
    db.select().from(fahrzeug).where(eq(fahrzeug.nutzerId, nutzerId)).orderBy(asc(fahrzeug.erstelltAm), asc(fahrzeug.id)),
    fahrzeugeLaden(nutzerId),
    zu(aufgabe), zu(tankung), zu(termin), zu(kosten),
    zu(dokument) as unknown as Promise<(typeof dokument.$inferSelect)[]>,
    db.select().from(bild).where(inArray(bild.fahrzeugId, meine)).orderBy(asc(bild.fahrzeugId), asc(bild.position)),
    schluesselListe(nutzerId),
  ]);

  const zip = new ZipFile();
  const aus = zip.outputStream as unknown as Readable & { destroy(e?: Error): void };
  let offen: Readable | undefined;
  const scheitern = (e: unknown) => {
    console.error("Export abgebrochen:", e);
    aus.destroy(e as Error);
  };
  zip.on("error", scheitern);
  // Bricht der Client ab, wird nichts mehr gelesen.
  aus.once("close", () => offen?.destroy());
  abbruch.addEventListener("abort", () => aus.destroy(), { once: true });

  /** Die Quelle wird erst geöffnet, wenn das ZIP bei diesem Eintrag angekommen ist. */
  const spaeter = (name: string, oeffnen: () => Readable | Promise<Readable>) =>
    zip.addReadStreamLazy(name, { compressionLevel: 1 }, async (fertig) => {
      try {
        if (aus.destroyed) return;
        offen = await oeffnen();
        offen.on("error", scheitern);
        fertig(null, offen);
      } catch (e) {
        scheitern(e);
      }
    });

  const fehlend: string[] = [];
  /** Fügt eine gespeicherte Datei an und gibt ihren Pfad zurück, oder "", wenn sie fehlt. */
  const ablegen = (schluessel: string, pfad: string) => {
    if (!dateien.has(schluessel)) {
      fehlend.push(pfad);
      return "";
    }
    spaeter(pfad, () => lesestrom(schluessel));
    return pfad;
  };

  const ordnerName = eindeutig();
  const bildPfade = new Map<string, string>();
  const dokumentPfade = new Map<string, string>();
  for (const f of fahrzeuge) {
    const ordner = ordnerName(sicher(`${f.marke} ${f.modell}`, 60) || "Fahrzeug");
    for (const [i, b] of f.bilder.entries())
      bildPfade.set(b.id, ablegen(bildSchluessel(nutzerId, b.id, 2000), `${ordner}/Fotos/${String(i + 1).padStart(2, "0")}.webp`));
    const dateiName = eindeutig();
    for (const d of dokumente.filter((d) => d.fahrzeugId === f.id))
      dokumentPfade.set(d.id, ablegen(dokumentSchluessel(nutzerId, d.id), `${ordner}/Dokumente/${dateiName(...teilen(d.dateiname, d.mime))}`));
    spaeter(`${ordner}/Fahrzeugmappe.pdf`, async () => Readable.from([await fahrzeugMappe(nutzerId, f)]));
  }

  const mitPfad = (zeilen: { id: string }[], pfade: Map<string, string>) => zeilen.map((z) => ({ ...z, pfad: pfade.get(z.id) }));
  zip.addBuffer(Buffer.from(LIESMICH.replaceAll("\n", "\r\n")), "LIESMICH.txt");
  const tabellen = [
    ["konto", user, konto], ["stufe", stufe, stufen], ["fahrzeuge", fahrzeug, autos], ["aufgaben", aufgabe, aufgaben], ["tankungen", tankung, tankungen],
    ["termine", termin, termine], ["kosten", kosten, kostenListe],
  ] as const;
  for (const [name, tabelle, zeilen] of tabellen) zip.addBuffer(csv(getTableColumns(tabelle), zeilen), `${name}.csv`);
  zip.addBuffer(csv(getTableColumns(dokument), mitPfad(dokumente, dokumentPfade), ["pfad"]), "dokumente.csv");
  zip.addBuffer(csv(getTableColumns(bild), mitPfad(bilder, bildPfade), ["pfad"]), "bilder.csv");
  if (fehlend.length)
    zip.addBuffer(Buffer.from(`\ufeffDiese Dateien waren auf dem Server nicht zu finden:\r\n\r\n${fehlend.join("\r\n")}\r\n`), "FEHLENDE-DATEIEN.txt");
  zip.end();
  return aus;
}
