import { useSyncExternalStore } from "react";

export type HinweisArt = "ok" | "fehler";
type Hinweis = { id: number; text: string; art: HinweisArt };

let liste: Hinweis[] = [];
let naechste = 1;
const hoerer = new Set<() => void>();
const LEER: Hinweis[] = [];

function setzen(neu: Hinweis[]) {
  liste = neu;
  hoerer.forEach((h) => h());
}

/** Kurze Meldung am Rand, z. B. nach dem Speichern: hinweis("Gespeichert"). */
export function hinweis(text: string, art: HinweisArt = "ok") {
  const id = naechste++;
  setzen([...liste.slice(-2), { id, text, art }]);
  setTimeout(() => setzen(liste.filter((h) => h.id !== id)), art === "fehler" ? 7000 : 3500);
}

export const useHinweise = () =>
  useSyncExternalStore((h) => { hoerer.add(h); return () => hoerer.delete(h); }, () => liste, () => LEER);
