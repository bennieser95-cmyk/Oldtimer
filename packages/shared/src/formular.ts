import { useState } from "react";
import { ApiFehler } from "./api.ts";

/**
 * Senden mit Ladezustand und Fehlern je Feld. Die Eingaben bleiben stehen.
 * `aktion` wirft bei Misserfolg einen ApiFehler, so wie alle Funktionen aus @oldtimer/shared/hooks.
 */
export function useFormular(aktion: () => Promise<unknown>) {
  const [laedt, setLaedt] = useState(false);
  const [felder, setFelder] = useState<Record<string, string>>({});
  const [meldung, setMeldung] = useState<string | null>(null);

  async function senden() {
    if (laedt) return;
    setLaedt(true);
    setFelder({});
    setMeldung(null);
    try {
      await aktion();
    } catch (e) {
      const f = e instanceof ApiFehler ? e.felder : {};
      setFelder(f);
      setMeldung(Object.keys(f).length ? "Bitte die markierten Felder prüfen." : fehlerText(e));
    } finally {
      setLaedt(false);
    }
  }
  return { senden, laedt, felder, meldung };
}

export const fehlerText = (e: unknown) => (e instanceof ApiFehler ? e.message : "Das hat nicht geklappt. Bitte noch einmal versuchen.");

/** Nur die geänderten Felder. So überschreibt ein länger offenes Formular nichts, was woanders inzwischen geändert wurde. */
export const geaendert = <T extends object>(neu: T, alt: { [K in keyof T]?: unknown }) =>
  Object.fromEntries(Object.entries(neu).filter(([k, v]) => !Object.is(v, alt[k as keyof T]))) as Partial<T>;
