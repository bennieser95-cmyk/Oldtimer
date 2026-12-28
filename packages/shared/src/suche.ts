import type { Fahrzeug } from "./schema.ts";

export type Sortierung = "marke" | "kennzeichen";

const klein = (t: string) => t.toLocaleLowerCase("de").replace(/ß/g, "ss");
// Zwei Lesarten, damit „muller“ und „mueller“ beide „Müller“ finden.
const ohneZeichen = (t: string) => klein(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const ausgeschrieben = (t: string) => klein(t).replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");

/** Jedes Wort muss in Marke, Modell oder Kennzeichen vorkommen. Kennzeichen auch ohne Leerzeichen und Strich. */
export function passt(f: Pick<Fahrzeug, "marke" | "modell" | "kennzeichen">, suche: string): boolean {
  const text = `${f.marke} ${f.modell} ${f.kennzeichen ?? ""}`;
  const eng = (t: string) => ohneZeichen(t).replace(/[^a-z0-9]/g, "");
  const teile = [ohneZeichen(text), ausgeschrieben(text), eng(f.kennzeichen ?? "")].join("\n");
  const woerter = ohneZeichen(suche).split(/\s+/).filter(Boolean);
  return woerter.every((w) => teile.includes(w)) || (eng(suche) !== "" && eng(f.kennzeichen ?? "").includes(eng(suche)));
}

const vergleich = new Intl.Collator("de", { numeric: true, sensitivity: "base" }).compare;
const nachName = (a: Fahrzeug, b: Fahrzeug) => vergleich(a.marke, b.marke) || vergleich(a.modell, b.modell);

/** Ohne Kennzeichen ans Ende. */
export const sortiert = (liste: Fahrzeug[], nach: Sortierung) =>
  [...liste].sort((a, b) =>
    nach === "marke" ? nachName(a, b)
    : (Number(!a.kennzeichen) - Number(!b.kennzeichen)) || vergleich(a.kennzeichen ?? "", b.kennzeichen ?? "") || nachName(a, b));
