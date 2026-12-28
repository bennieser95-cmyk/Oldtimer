import type { Aufgabe, Fahrzeug, Kosten, Tankung, Termin } from "./schema.ts";
import { kmText } from "./texte.ts";

export type Ampel = "ok" | "bald" | "faellig" | "unbekannt";
export type Pruefpunkt = { schluessel: "reifendruck" | "reifenalter" | "oel" | "hu"; titel: string; ampel: Ampel; hinweis: string };

/** Schwellen sind Annahmen, siehe docs/fragen.md. Nur hier ändern. */
export const GRENZEN = {
  druckBald: 0.2, druckFaellig: 0.5, // bar Abweichung vom Soll
  reifenBaldJahre: 6, reifenFaelligJahre: 10,
  oelBaldKm: 1000, oelBaldTage: 30,
  huBaldTage: 60,
};

export const heuteIso = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const utc = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const tageBis = (iso: string, heute = heuteIso()) => Math.round((utc(iso) - utc(heute)) / 86_400_000);

export function plusTage(iso: string, tage: number): string {
  return new Date(utc(iso) + tage * 86_400_000).toISOString().slice(0, 10);
}
/** 31.01. plus 1 Monat ergibt den letzten Februartag, nicht Anfang März. */
export function plusMonate(iso: string, monate: number): string {
  const j = +iso.slice(0, 4), m = +iso.slice(5, 7) - 1 + monate, t = +iso.slice(8, 10);
  const letzter = new Date(Date.UTC(j, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(j, m, Math.min(t, letzter))).toISOString().slice(0, 10);
}

export const kwAusPs = (ps: number) => Math.round(ps * 0.73549875);

const RANG: Record<Ampel, number> = { unbekannt: 0, ok: 1, bald: 2, faellig: 3 };
export const schlimmste = (liste: Ampel[]): Ampel => liste.reduce<Ampel>((a, b) => (RANG[b] > RANG[a] ? b : a), "unbekannt");

const nachTagen = (tage: number, bald: number): Ampel => (tage < 0 ? "faellig" : tage <= bald ? "bald" : "ok");
const inTagen = (t: number) => (t < 0 ? `seit ${-t} ${t === -1 ? "Tag" : "Tagen"} überfällig` : t === 0 ? "heute fällig" : `noch ${t} ${t === 1 ? "Tag" : "Tage"}`);

export function druckAmpel(soll: number | null, ist: number | null): Ampel {
  if (soll == null || ist == null) return "unbekannt";
  const abw = Math.round(Math.abs(soll - ist) * 100) / 100; // Gleitkomma: 2.1 - 1.9 ist sonst 0.20000000000000018
  return abw >= GRENZEN.druckFaellig ? "faellig" : abw >= GRENZEN.druckBald ? "bald" : "ok";
}

export function pruefpunkte(f: Fahrzeug, heute = heuteIso()): Pruefpunkt[] {
  const vorne = druckAmpel(f.druckSollVorne, f.druckIstVorne), hinten = druckAmpel(f.druckSollHinten, f.druckIstHinten);
  const druck = schlimmste([vorne, hinten]);
  const achsen = [vorne === druck && "vorne", hinten === druck && "hinten"].filter(Boolean).join(" und ");

  const reifenJahre = [f.reifenBaujahrVorne, f.reifenBaujahrHinten].filter((j) => j != null);
  const alter = reifenJahre.length ? +heute.slice(0, 4) - Math.min(...reifenJahre) : null;

  const oel: { ampel: Ampel; text: string }[] = [];
  if (f.oelwechselKm != null && f.oelIntervallKm != null) {
    const rest = f.oelwechselKm + f.oelIntervallKm - f.kmStand;
    oel.push({ ampel: rest < 0 ? "faellig" : rest <= GRENZEN.oelBaldKm ? "bald" : "ok", text: rest < 0 ? `seit ${kmText(-rest)} überfällig` : `noch ${kmText(rest)}` });
  }
  if (f.oelwechselAm != null && f.oelIntervallMonate != null) {
    const t = tageBis(plusMonate(f.oelwechselAm, f.oelIntervallMonate), heute);
    oel.push({ ampel: nachTagen(t, GRENZEN.oelBaldTage), text: inTagen(t) });
  }
  const oelAmpel = schlimmste(oel.map((o) => o.ampel));

  const hu = f.huFaelligAm ? tageBis(f.huFaelligAm, heute) : null;
  return [
    { schluessel: "reifendruck", titel: "Reifendruck", ampel: druck, hinweis: druck === "unbekannt" ? "Soll- und Istwert eintragen" : druck === "ok" ? "Passt zum Sollwert" : `Weicht ${achsen} vom Sollwert ab` },
    { schluessel: "reifenalter", titel: "Reifenalter", ampel: alter == null ? "unbekannt" : alter >= GRENZEN.reifenFaelligJahre ? "faellig" : alter >= GRENZEN.reifenBaldJahre ? "bald" : "ok", hinweis: alter == null ? "Baujahr der Reifen eintragen" : `${alter} ${alter === 1 ? "Jahr" : "Jahre"} alt` },
    { schluessel: "oel", titel: "Ölwechsel", ampel: oelAmpel, hinweis: oel.find((o) => o.ampel === oelAmpel)?.text ?? "Letzten Ölwechsel und Intervall eintragen" },
    { schluessel: "hu", titel: "Hauptuntersuchung", ampel: hu == null ? "unbekannt" : nachTagen(hu, GRENZEN.huBaldTage), hinweis: hu == null ? "Fälligkeit eintragen" : inTagen(hu) },
  ];
}

export const fahrzeugAmpel = (f: Fahrzeug, heute = heuteIso()) => schlimmste(pruefpunkte(f, heute).map((p) => p.ampel));

const nachKm = (a: Tankung, b: Tankung) => a.kmStand - b.kmStand || a.datum.localeCompare(b.datum) || a.erstelltAm.localeCompare(b.erstelltAm);

/** Verbrauch je Volltankung in l/100 km: alle Liter seit der vorigen Volltankung, geteilt durch die Strecke. */
export function verbrauchJeTankung(tankungen: Tankung[]): Map<string, number> {
  const ergebnis = new Map<string, number>();
  let vorigeKm: number | null = null, liter = 0;
  for (const t of [...tankungen].sort(nachKm)) {
    liter += t.liter;
    if (!t.vollgetankt) continue;
    if (vorigeKm != null && t.kmStand > vorigeKm) ergebnis.set(t.id, (liter / (t.kmStand - vorigeKm)) * 100);
    vorigeKm = t.kmStand;
    liter = 0;
  }
  return ergebnis;
}

export function durchschnittsverbrauch(tankungen: Tankung[]): number | null {
  const s = [...tankungen].sort(nachKm);
  const erste = s.findIndex((t) => t.vollgetankt), letzte = s.findLastIndex((t) => t.vollgetankt);
  if (erste < 0 || letzte <= erste) return null;
  const strecke = s[letzte]!.kmStand - s[erste]!.kmStand;
  if (strecke <= 0) return null;
  return (s.slice(erste + 1, letzte + 1).reduce((l, t) => l + t.liter, 0) / strecke) * 100;
}

export type Kostenart = Kosten["kategorie"] | "kraftstoff";
/** Tankungen zählen automatisch als Kraftstoffkosten. */
export function kostenUebersicht(kosten: Kosten[], tankungen: Tankung[], jahr?: number) {
  const imJahr = (d: string) => jahr == null || +d.slice(0, 4) === jahr;
  const jeArt = {} as Record<Kostenart, number>;
  const jeMonat = Array<number>(12).fill(0);
  let summe = 0;
  const dazu = (art: Kostenart, datum: string, cent: number) => {
    if (!imJahr(datum)) return;
    jeArt[art] = (jeArt[art] ?? 0) + cent;
    jeMonat[+datum.slice(5, 7) - 1]! += cent;
    summe += cent;
  };
  for (const k of kosten) dazu(k.kategorie, k.datum, k.betragCent);
  for (const t of tankungen) dazu("kraftstoff", t.datum, t.betragCent);
  return { summe, jeArt, jeMonat };
}

export const anstehend = (termine: Termin[], heute = heuteIso()) =>
  termine.filter((t) => !t.erledigt && t.datum >= heute).sort((a, b) => a.datum.localeCompare(b.datum) || (a.uhrzeit ?? "").localeCompare(b.uhrzeit ?? ""));
export const ueberfaellig = (termine: Termin[], heute = heuteIso()) =>
  termine.filter((t) => !t.erledigt && t.datum < heute).sort((a, b) => b.datum.localeCompare(a.datum));

const PRIO = { hoch: 0, mittel: 1, niedrig: 2 } as const;
export const offeneAufgaben = (aufgaben: Aufgabe[]) =>
  aufgaben.filter((a) => !a.erledigtAm).sort((a, b) => PRIO[a.prioritaet] - PRIO[b.prioritaet] || (a.faelligAm ?? "9999").localeCompare(b.faelligAm ?? "9999"));

/** Zeitpunkt der Mitteilung (Ortszeit 9 Uhr) oder null, wenn keine gewünscht oder schon vorbei. */
export function erinnerungAm(t: Termin, jetzt = new Date()): Date | null {
  if (t.erledigt || t.erinnerungTage == null) return null;
  const iso = plusTage(t.datum, -t.erinnerungTage);
  const d = new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10), 9);
  return d > jetzt ? d : null;
}
