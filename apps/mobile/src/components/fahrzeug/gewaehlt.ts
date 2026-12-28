import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

let gemerkt: string | null = null;

/** Zuletzt gewähltes Fahrzeug. `undefined`, solange der Speicher gelesen wird. */
export function useGewaehlt() {
  const [id, setId] = useState<string | null | undefined>(gemerkt ?? undefined);
  useEffect(() => {
    if (id === undefined) AsyncStorage.getItem("fahrzeug").then((w) => setId(gemerkt ?? w), () => setId(null));
  }, [id]);
  const waehlen = (neu: string) => {
    gemerkt = neu;
    setId(neu);
    AsyncStorage.setItem("fahrzeug", neu).catch(() => {});
  };
  return [id, waehlen] as const;
}
