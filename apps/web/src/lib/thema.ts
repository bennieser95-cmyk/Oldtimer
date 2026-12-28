import { useSyncExternalStore } from "react";

export type Thema = "system" | "hell" | "dunkel";

const hoerer = new Set<() => void>();
const melden = () => hoerer.forEach((h) => h());

function lesen(): Thema {
  const t = document.documentElement.dataset.thema;
  return t === "hell" || t === "dunkel" ? t : "system";
}

function setzen(t: Thema) {
  if (t === "system") delete document.documentElement.dataset.thema;
  else document.documentElement.dataset.thema = t;
  try {
    if (t === "system") localStorage.removeItem("thema");
    else localStorage.setItem("thema", t);
  } catch {
    // Speicher gesperrt: Die Wahl gilt dann nur bis zum nächsten Laden.
  }
  melden();
}

export function useThema() {
  const thema = useSyncExternalStore<Thema>((h) => { hoerer.add(h); return () => hoerer.delete(h); }, lesen, () => "system");
  return [thema, setzen] as const;
}
