import type { Fahrzeug } from "./schema.ts";

/** Einzige Stelle für Preise und Grenzen. Der Server prüft sie, die Oberflächen zeigen sie nur an. */
export const PREISE = { aboCent: 2900, einmalCent: 7900 } as const;
export const TEST_TAGE = 7;
export const FREIE_FAHRZEUGE = 1;

export type Stufenart = "kostenlos" | "test" | "abo" | "einmal";
/** Antwort von GET und POST /api/stufe. */
export type Stufe = {
  art: Stufenart;
  /** Ende von Test oder Abo als Zeitstempel, sonst null. */
  bis: string | null;
  /** Der Test geht nur einmal je Konto. */
  testMoeglich: boolean;
  /** Noch keine echte Zahlung: Käufe sind auf diesem Server simuliert. Falsch: Käufe sind hier nicht möglich. */
  simuliert: boolean;
};
/** „zuruecksetzen“ gehört nur zur Simulation: zurück auf Kostenlos, der Test ist wieder möglich. */
export const STUFENAKTIONEN = ["testen", "abo", "einmal", "zuruecksetzen"] as const;
export type Stufenaktion = (typeof STUFENAKTIONEN)[number];

export const unbegrenzt = (art: Stufenart) => art !== "kostenlos";

/**
 * IDs der Fahrzeuge, die über der Grenze liegen: Dort ist nur Neues gesperrt (Einträge, Fotos, Dokumente).
 * Lesen, Ändern, Löschen und Exportieren gehen immer. Frei bleibt das zuerst angelegte.
 */
export function gesperrteFahrzeuge(fahrzeuge: Pick<Fahrzeug, "id" | "erstelltAm">[], art: Stufenart): Set<string> {
  if (unbegrenzt(art)) return new Set();
  const alt = [...fahrzeuge].sort((a, b) => a.erstelltAm.localeCompare(b.erstelltAm) || a.id.localeCompare(b.id));
  return new Set(alt.slice(FREIE_FAHRZEUGE).map((f) => f.id));
}
export const fahrzeugMoeglich = (anzahl: number, art: Stufenart) => unbegrenzt(art) || anzahl < FREIE_FAHRZEUGE;

/** Status 402: über der Grenze der Stufe. */
export const GESPERRT_STATUS = 402;
