import type { Beleg } from "@oldtimer/shared";

export type Wort = { text: string; sicher: number };
/** Eine gelesene Zeile: ihre Wörter mit der Konfidenz von Tesseract (0 bis 100). */
export type Zeile = Wort[];

/** Darunter gilt eine Zahl als nicht sicher gelesen. */
export const SCHWELLE = 75;

/** Tesseract liest das Komma oft als Punkt. Zwei Nachkommastellen sind eindeutig: Datum und Tausender sehen anders aus. */
const KOMMA = String.raw`[.,]`;
const alsZahl = (s: string) => Number(s.replace(",", "."));

type Z = { text: string; sicher: (von: number, bis: number) => number };
function aufbereitet(woerter: Zeile): Z {
  let text = "";
  const stellen = woerter.map((w) => {
    const von = text ? text.length + 1 : 0;
    text += (text ? " " : "") + w.text;
    return { von, bis: text.length, sicher: w.sicher };
  });
  return { text, sicher: (von, bis) => Math.min(100, ...stellen.filter((s) => s.von < bis && s.bis > von).map((s) => s.sicher)) };
}

/** Der Wert, wenn alle Fundstellen ihn sicher und übereinstimmend nennen. */
function einig<T>(funde: { wert: T | null; sicher: number }[]): T | null {
  if (!funde.length || funde.some((f) => f.wert === null || f.sicher < SCHWELLE)) return null;
  return funde.every((f) => f.wert === funde[0].wert) ? funde[0].wert : null;
}

const DATUM = /(?<![\d.,-])(?:(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})|(\d{4})-(\d\d)-(\d\d))(?![\d-]|[.,]\d)/g;
/** Termine, die nie das Belegdatum sind. Tesseract verliert Umlautpunkte, darum auch „fallig“. */
const KEIN_BELEGDATUM = /f(?:ä|ae?)llig|g(?:ü|ue?)ltig|zahlbar|zahlen bis|erstzulass|zulassung|geburt|beginn|ablauf|zeitraum|\bbis\b|\bab\b|\bvom\b.*\bbis\b|n(?:ä|ae?)chste|termin|\bhu\b|seit/i;

function datumAus(zeilen: Z[], heute: string): string | null {
  const raenge: { wert: string | null; sicher: number }[][] = [[], [], [], []];
  for (const z of zeilen) {
    const t = z.text;
    const rang = /(rechnungs|beleg|bescheid)[- ]?datum/i.test(t) ? 0 : /liefer|leistung/i.test(t) ? 3 : /datum/i.test(t) ? 1 : 2;
    const funde = [...t.matchAll(DATUM)];
    // Beschriftet, aber nicht lesbar: dann nicht auf ein schwächeres Datum ausweichen.
    if (!funde.length && rang < 2 && /datum\W*\S*\d/i.test(t)) raenge[rang].push({ wert: null, sicher: 0 });
    if (rang === 2 && KEIN_BELEGDATUM.test(t)) continue;
    for (const m of funde) {
      const [j, mo, d] = m[4] ? [+m[4], +m[5], +m[6]] : [m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]];
      const x = new Date(Date.UTC(j, mo - 1, d));
      const iso = x.toISOString().slice(0, 10);
      // „3.01.2026“ ist meist ein angeschnittenes 13., 23. oder 03.01.
      const angeschnitten = !m[4] && m[1].length === 1 && m[2][0] === "0";
      const echt = !angeschnitten && x.getUTCFullYear() === j && x.getUTCMonth() === mo - 1 && x.getUTCDate() === d && j >= 2000 && iso <= heute;
      raenge[rang].push({ wert: echt ? iso : null, sicher: z.sicher(m.index, m.index + m[0].length) });
    }
  }
  return einig(raenge.find((r) => r.length) ?? []);
}

const GELD = /(?<![\d.,-])(\d{1,3}(?:\.\d{3})+|\d+)[.,](\d{2})(?![\d%]|[.,]\d|\.(?=\s|$)|\s?%|\s?-(?!\S)|\s?uhr)/gi;
const geld = (z: Z) => [...z.text.matchAll(GELD)].map((m) => ({
  wert: Number(m[1].replaceAll(".", "")) * 100 + Number(m[2]),
  sicher: z.sicher(m.index, m.index + m[0].length),
}));
const NIE_ENDBETRAG = /netto|zwischen|gegeben|rück|rueck|wechselgeld|\bbar\b|rabatt|skonto|anzahlung|guthaben/i;
const STEUERANTEIL = /mwst|mw\.st|\bust\b|mehrwertsteuer|umsatzsteuer|versicherungssteuer|versicherungsteuer/i;
const istAnteil = (t: string) => STEUERANTEIL.test(t) && !/inkl|incl|einschl/i.test(t);
/** Von eindeutig nach schwach. */
const ENDBETRAG = [
  /zu ?zahlen|zahlbetrag|endbetrag|gesamtbetrag|gesamtsumme|rechnungsbetrag/i,
  /gesamt|summe|total|brutto/i,
  /\bbetrag\b|^\W*(eur\b|€)/i,
];

function betragAus(zeilen: Z[]): number | null {
  const erlaubt = zeilen.filter((z) => !NIE_ENDBETRAG.test(z.text) && !istAnteil(z.text));
  for (const wort of ENDBETRAG) {
    const funde = erlaubt.filter((z) => wort.test(z.text)).flatMap((z): { wert: number | null; sicher: number }[] => {
      const g = geld(z);
      if (g.length) return [g.at(-1)!];
      // Schlüsselwort mit unlesbarer Zahl: nicht auf eine schwächere Zeile ausweichen.
      return /\d[.,]\s?\d|\d{3}/.test(z.text.replace(DATUM, "")) ? [{ wert: null, sicher: 0 }] : [];
    });
    if (!funde.length) continue;
    const betrag = einig<number>(funde);
    if (betrag === null || betrag <= 0) return null;
    // Gegenproben: Kein Posten ist größer als die Summe, und Netto plus Steuer ergibt sie.
    if (erlaubt.some((z) => geld(z).some((g) => g.wert > betrag && g.sicher >= SCHWELLE))) return null;
    const netto = zeilen.filter((z) => /netto/i.test(z.text)).flatMap(geld);
    const steuer = zeilen.filter((z) => istAnteil(z.text) && !/netto/i.test(z.text)).flatMap((z) => geld(z).slice(-1));
    if (netto.length === 1 && steuer.length === 1 && Math.abs(netto[0].wert + steuer[0].wert - betrag) > 2) return null;
    return betrag;
  }
  return null;
}

const SPRIT = /diesel|benzin|super ?(e ?5|e ?10|plus|95|98)|\bsuper\b|kraftstoff|ultimate/i;
const ZAPFEN = /\bliter\b|\bltr\b|(€|eur) ?\/ ?[l1|]|s(ä|ae)ule|zapf|tankstelle|literpreis/i;
const ARBEIT = /arbeitslohn|arbeitszeit|arbeitswert|\bAW\b|montagelohn|inspektion|reparatur|meisterbetrieb|werkstatt(?!bindung)/i;
const ARTEN = {
  steuer: /kraftfahrzeugsteuer|kfz[- ]?steuer|hauptzollamt|steuerbescheid/i,
  versicherung: /versicherung(?!s?steuer)|police\b|haftpflicht|kasko|beitragsrechnung/i,
  pflege: /waschanlage|wagenw(ä|ae)sche|autow(ä|ae)sche|politur|aufbereitung|fahrzeugpflege|versiegelung|innenreinigung/i,
  werkstatt: ARBEIT,
  teile: /ersatzteil|autoteile|teilehandel|teileversand|artikel[- ]?nr|art\.[- ]?nr|versandkosten/i,
} as const;

const STUECK = /(?<![\d.,])(\d{1,3}[.,]\d{2})(?:(?![\d.,])|[1I|](?!\d))/g;
const JE_STUECK = /(?<![\d.,])([12][.,]\d{3})(?=[1I|]?(?!\d))/g;

/**
 * Menge ohne lesbare Einheit (Spalten, „42,171“ für „42,17l“): gilt nur, wenn Menge × Literpreis (beide in
 * derselben oder der Nachbarzeile) genau einen Betrag auf dem Beleg ergibt. Drei Lesungen müssen zusammenpassen.
 */
function nachgerechnet(zeilen: Z[]) {
  const betraege = zeilen.flatMap(geld).filter((g) => g.sicher >= SCHWELLE);
  const funde = new Map<number, number>();
  // Ohne Blick auf die Konfidenz: Die Rechnung selbst ist die Gegenprobe.
  const lies = (z: Z, muster: RegExp) => [...z.text.matchAll(muster)].map((m) => alsZahl(m[1]));
  zeilen.forEach((z, i) => {
    for (const preis of lies(z, JE_STUECK))
      for (const nachbar of zeilen.slice(Math.max(0, i - 1), i + 2))
        for (const menge of lies(nachbar, STUECK))
          if (menge >= 1 && menge <= 200 && betraege.some((g) => Math.abs(g.wert - Math.round(menge * preis * 100)) <= 1)) funde.set(menge, preis);
  });
  return funde.size === 1 ? [...funde.keys()][0] : null;
}

function artAus(text: string, gerechnet: boolean): Beleg["art"] {
  const treffer = (Object.keys(ARTEN) as (keyof typeof ARTEN)[]).filter((a) => ARTEN[a].test(text));
  if (SPRIT.test(text) && (ZAPFEN.test(text) || gerechnet) && treffer.every((a) => a === "pflege")) return "tankung";
  // Eine Werkstattrechnung führt auch Teile auf.
  const rest = treffer.includes("werkstatt") ? treffer.filter((a) => a !== "teile") : treffer;
  return rest.length === 1 ? rest[0] : null;
}

// Tesseract liest das einzelne „l“ oft als 1, I oder Strich. Das zählt nur vor „x Preis“ und nach „EUR/“.
// Zapfsäulen drucken zwei Nachkommastellen. Drei sind ein Lesefehler („62,381“ für „62,38 l“) oder der Literpreis.
const MENGE = /(?<![\d.,])(\d{1,3}[.,]\d{2}) ?(?:(?:l|ltr\.?|liter)(?![\w/])|[1I|](?=$| x ))|(?<![\/\w])(?:menge|liter|abgabe) ?:? (\d{1,3}[.,]\d{2})(?![\d.,])(?! ?(?:€|eur))/gi;
const JE_LITER = String.raw`(?:€|eur) ?\/ ?(?:liter|[l1I|])(?!\w)`;
const PREIS = new RegExp(String.raw`(?<![\d.,])(\d${KOMMA}\d{2,3}) ?${JE_LITER}|(?:literpreis|preis ?\/ ?(?:liter|l\b)|${JE_LITER}) ?:? ?(\d${KOMMA}\d{2,3})(?!\d)`, "gi");
const zahlen = (zeilen: Z[], muster: RegExp) => zeilen.flatMap((z) => [...z.text.matchAll(muster)].map((m) => {
  const zahl = m[1] ?? m[2];
  const von = m.index + m[0].indexOf(zahl);
  // Nur die Zahl muss sicher sein, nicht die Einheit daneben.
  return { wert: alsZahl(zahl), sicher: z.sicher(von, von + zahl.length) };
}));

/** Reine Funktion. Lieber null als ein falscher Wert. */
export function auswerten(gelesen: Zeile[], heute = new Date().toLocaleDateString("sv-SE")): Beleg {
  const zeilen = gelesen.map(aufbereitet);
  const menge = nachgerechnet(zeilen);
  const art = artAus(zeilen.map((z) => z.text).join("\n"), menge !== null);
  let betragCent = betragAus(zeilen);
  let liter: number | null = null;
  if (art === "tankung") {
    liter = einig(zahlen(zeilen, MENGE));
    if (liter !== null && (liter < 1 || liter > 200)) liter = null;
    const preis = einig(zahlen(zeilen, PREIS));
    if (liter !== null && preis !== null) {
      const sprit = Math.round(liter * preis * 100);
      // Die Zapfsäule rechnet mit mehr Stellen, als auf dem Beleg stehen: 2 Cent Spiel.
      if (!zeilen.some((z) => geld(z).some((g) => Math.abs(g.wert - sprit) <= 2))) {
        liter = null;
        if (betragCent !== null && betragCent < sprit) betragCent = null;
      }
    }
    liter ??= menge;
  }
  return { datum: datumAus(zeilen, heute), betragCent, art, liter };
}

/** Mehrere Lesungen desselben Belegs: Eine darf ergänzen, bei Widerspruch bleibt das Feld leer. */
export function abgleichen(...lesungen: Beleg[]): Beleg {
  const feld = <K extends keyof Beleg>(k: K): Beleg[K] | null => {
    const werte = new Set(lesungen.map((l) => l[k]).filter((w) => w !== null));
    return werte.size === 1 ? [...werte][0] : null;
  };
  const art = feld("art");
  return { datum: feld("datum"), betragCent: feld("betragCent"), art, liter: art === "tankung" ? feld("liter") : null };
}
