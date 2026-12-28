import { createContext } from "react";

/** Von der Formularseite an ihre Felder. Außerhalb eines Formulars passiert nichts. */
export const Formularstand = createContext({
  /** Ein Feld wurde geändert: vor dem Schließen nachfragen. */
  benutzt: () => {},
  /** Vor dem Schließen nach dem Löschen: nicht mehr nachfragen. */
  freigeben: () => {},
});
