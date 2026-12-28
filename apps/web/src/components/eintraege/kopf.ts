import { useState, type Dispatch, type SetStateAction } from "react";
import type { Beleg, Fahrzeug } from "@oldtimer/shared";

/** Was Tank- und Kostenformular gemeinsam haben. */
export type Kopf = { auto: string | null; datum: string | null; euro: number | null };

/** Formular nach „Beleg scannen“. */
export type BelegModus = {
  werte: Beleg;
  /** Liegt außen, damit beim Umschalten zwischen Tankung und Kosten nichts verloren geht. */
  kopf: [Kopf, Dispatch<SetStateAction<Kopf>>];
  autos: Fahrzeug[];
  /** Der Eintrag ist gespeichert, jetzt fehlt nur noch das Bild. */
  gespeichert: (fahrzeugId: string, titel: string) => void;
};

export function useKopf(beleg: BelegModus | undefined, anfang: () => Kopf) {
  const eigen = useState(anfang);
  const [kopf, setKopf] = beleg?.kopf ?? eigen;
  const setze = <K extends keyof Kopf>(k: K) => (v: Kopf[K]) => setKopf((alt) => ({ ...alt, [k]: v }));
  return { ...kopf, setAuto: setze("auto"), setDatum: setze("datum"), setEuro: setze("euro") };
}

/** Hinweis an einem Feld, das auf dem Beleg nicht sicher lesbar war. Er verschwindet, sobald etwas drinsteht. */
export const nichtErkannt = (beleg: BelegModus | undefined, feld: keyof Beleg, wert: unknown) =>
  beleg && beleg.werte[feld] === null && wert == null ? "Nicht erkannt" : undefined;
