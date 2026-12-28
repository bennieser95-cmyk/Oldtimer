/** Grenze der Stufe: Was ist für Neues gesperrt? Lädt die Stufe noch oder scheitert sie, ist nichts gesperrt. */
import { useRouter } from "expo-router";
import { fahrzeugMoeglich, gesperrteFahrzeuge } from "@oldtimer/shared";
import { useFahrzeuge, useStufe } from "@oldtimer/shared/hooks";

export function useGrenze() {
  const art = useStufe().data?.art, autos = useFahrzeuge().data;
  return {
    gesperrt: art && autos ? gesperrteFahrzeuge(autos, art) : new Set<string>(),
    voll: !!art && !!autos && !fahrzeugMoeglich(autos.length, art),
  };
}

/** Für Knöpfe, die etwas Neues anlegen: führt über der Grenze zur Erklärung statt zum Formular. */
export function useNeu() {
  const router = useRouter(), { gesperrt, voll } = useGrenze();
  return {
    eintrag: (fahrzeugId: string | null | undefined, weiter: () => unknown) =>
      fahrzeugId && gesperrt.has(fahrzeugId) ? router.push({ pathname: "/stufen", params: { grund: "eintrag" } }) : void weiter(),
    fahrzeug: (weiter: () => unknown) => (voll ? router.push({ pathname: "/stufen", params: { grund: "fahrzeug" } }) : void weiter()),
  };
}
