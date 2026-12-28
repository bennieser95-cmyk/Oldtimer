import { useSyncExternalStore } from "react";
import { Appearance, Platform, useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { FARBEN } from "@oldtimer/shared";

export type Thema = "system" | "hell" | "dunkel";
export type Farben = { [K in keyof typeof FARBEN.hell]: string };

let thema: Thema | null = null; // null, bis der Speicher gelesen ist
const hoerer = new Set<() => void>();

function anwenden(neu: Thema) {
  thema = neu;
  // Damit auch Tastatur, Datumsauswahl und Systemdialoge folgen. Der Browser kennt das nicht.
  if (Platform.OS !== "web") Appearance.setColorScheme(neu === "system" ? "unspecified" : neu === "hell" ? "light" : "dark");
  hoerer.forEach((h) => h());
}

AsyncStorage.getItem("thema").then((t) => anwenden(t === "hell" || t === "dunkel" ? t : "system"), () => anwenden("system"));

function setzen(neu: Thema) {
  anwenden(neu);
  // Klappt das Speichern nicht, gilt die Wahl bis zum nächsten Start.
  AsyncStorage.setItem("thema", neu).catch(() => {});
}

/** Gewählte Darstellung, null solange sie noch geladen wird. */
export function useThema() {
  const wert = useSyncExternalStore((h) => { hoerer.add(h); return () => { hoerer.delete(h); }; }, () => thema, () => thema);
  return [wert, setzen] as const;
}

export function useDunkel() {
  const [wahl] = useThema(), system = useColorScheme();
  return wahl === "dunkel" || (wahl !== "hell" && system === "dark");
}

export const useFarben = (): Farben => FARBEN[useDunkel() ? "dunkel" : "hell"];
