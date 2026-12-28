export const APP_NAME = "Oldtimer Garage";

export const gruss = (stunde: number) => (stunde < 11 ? "Guten Morgen" : stunde < 18 ? "Guten Tag" : "Guten Abend");

export const TEXTE = {
  getriebe: { schaltung: "Schaltgetriebe", automatik: "Automatik", halbautomatik: "Halbautomatik" },
  kraftstoff: { benzin: "Benzin", diesel: "Diesel", gas: "Gas", elektro: "Elektro", sonstiges: "Sonstiges" },
  bereich: {
    motor: "Motor", reifen: "Reifen", bremsen: "Bremsen", elektrik: "Elektrik",
    karosserie: "Karosserie", innenraum: "Innenraum", sonstiges: "Sonstiges",
  },
  prioritaet: { niedrig: "Niedrig", mittel: "Mittel", hoch: "Hoch" },
  dokument: {
    fahrzeugschein: "Fahrzeugschein", gutachten: "Gutachten", rechnung: "Rechnung",
    versicherung: "Versicherung", sonstiges: "Sonstiges",
  },
  termin: { hu: "Hauptuntersuchung", service: "Service", versicherung: "Versicherung", treffen: "Treffen", sonstiges: "Sonstiges" },
  kosten: {
    kraftstoff: "Kraftstoff", werkstatt: "Werkstatt", teile: "Teile", versicherung: "Versicherung",
    steuer: "Steuer", pflege: "Pflege", sonstiges: "Sonstiges",
  },
  ampel: { ok: "In Ordnung", bald: "Bald fällig", faellig: "Fällig", unbekannt: "Keine Angabe" },
} as const;

export const MONATE = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
] as const;

// Von Hand statt Intl: Hermes auf iOS/Android und Browser liefern sonst unterschiedliche Leerzeichen.
export function zahlText(n: number, stellen = 0): string {
  const [ganz = "0", rest] = Math.abs(n).toFixed(stellen).split(".");
  const mitPunkt = ganz.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const minus = n < 0 && Number(Math.abs(n).toFixed(stellen)) !== 0 ? "-" : "";
  return minus + mitPunkt + (rest ? `,${rest}` : "");
}
export const kmText = (km: number) => `${zahlText(km)} km`;
export const euroText = (cent: number) => `${zahlText(cent / 100, 2)} €`;
export const barText = (bar: number) => `${zahlText(bar, 1)} bar`;
export function datumText(iso: string): string {
  const [j, m, t] = iso.slice(0, 10).split("-");
  return `${t}.${m}.${j}`;
}
export function saisonText(von: number | null, bis: number | null): string | null {
  return von && bis ? `${MONATE[von - 1]} bis ${MONATE[bis - 1]}` : null;
}

/** Liest deutsche und englische Schreibweise: "1.234,5", "2,1" und "2.1". Leer oder ungültig ergibt null. */
export function zahlLesen(eingabe: string): number | null {
  const s = eingabe.trim().replace(/\s/g, "");
  if (!s) return null;
  const norm = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s;
  return /^-?\d+(\.\d+)?$/.test(norm) ? Number(norm) : null;
}
