import type { Kosten } from "./schema.ts";

/** Ergebnis von POST /api/belege. Es wird nichts gespeichert. null heißt: nicht sicher lesbar, nie geraten. */
export type Beleg = {
  datum: string | null;
  betragCent: number | null;
  /** „tankung“ führt ins Tankprotokoll, alles andere zu den Kosten. */
  art: "tankung" | Kosten["kategorie"] | null;
  /** Nur bei Tankbelegen. */
  liter: number | null;
};
/** Lesen kann der Server nur Bilder. */
export const BELEG_MIMES = ["image/jpeg", "image/png", "image/webp"] as const;
