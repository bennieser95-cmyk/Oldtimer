"use client";

import { useThema } from "@/lib/thema";
import { Segment } from "./auswahl";

const OPTIONEN = { system: "System", hell: "Hell", dunkel: "Dunkel" };

export function Themawahl() {
  const [thema, setThema] = useThema();
  return <Segment label="Darstellung" optionen={OPTIONEN} wert={thema} onWert={setThema} />;
}
