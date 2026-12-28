import type { Fahrzeug } from "@oldtimer/shared";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "../db/index.ts";
import { aufgabe, dokument, kosten, tankung, termin } from "../db/schema.ts";
import { bildSchluessel, lesen } from "../speicher.ts";
import { mappeErzeugen } from "./mappe.ts";

/** Wie in der Schnittstelle: Zeitstempel als Text. */
const alsText = <T extends { erstelltAm: Date }>(zeilen: T[]) => zeilen.map((z) => ({ ...z, erstelltAm: z.erstelltAm.toISOString() }));

/** PDF-Mappe eines Fahrzeugs. Die Abfragen filtern nur nach dem Fahrzeug: Den Besitz prüft der Aufrufer. */
export async function fahrzeugMappe(nutzerId: string, fahrzeug: Fahrzeug): Promise<Buffer> {
  const [aufgaben, tankungen, termine, kostenListe, dokumente, bilder] = await Promise.all([
    db.select().from(aufgabe).where(eq(aufgabe.fahrzeugId, fahrzeug.id)).orderBy(asc(aufgabe.erstelltAm)),
    db.select().from(tankung).where(eq(tankung.fahrzeugId, fahrzeug.id)),
    db.select().from(termin).where(eq(termin.fahrzeugId, fahrzeug.id)),
    db.select().from(kosten).where(eq(kosten.fahrzeugId, fahrzeug.id)),
    db.select().from(dokument).where(eq(dokument.fahrzeugId, fahrzeug.id)).orderBy(desc(dokument.erstelltAm)),
    // Eine fehlende Bilddatei soll nicht die ganze Mappe verhindern.
    Promise.all(fahrzeug.bilder.map((b) => lesen(bildSchluessel(nutzerId, b.id, 2000)).then((daten) => ({ daten }), () => null))),
  ]);
  return mappeErzeugen({
    fahrzeug,
    aufgaben: alsText(aufgaben),
    tankungen: alsText(tankungen),
    termine: alsText(termine),
    kosten: alsText(kostenListe),
    dokumente: alsText(dokumente),
    bilder: bilder.filter((b) => b != null),
  });
}
