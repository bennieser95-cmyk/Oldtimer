import { use } from "react";
import { StyleSheet } from "react-native";
import { SCHRIFT } from "@/lib/masse";
import { Formularstand } from "@/lib/formularstand";
import { useDunkel, useFarben } from "@/lib/thema";
import type { DatumfeldProps } from "./datumfeld";
import { Rahmen, useFeldStil } from "./feld";

/** Browserfassung: das Datumsfeld des Browsers. */
export function Datumfeld({ wert, onWert, art = "datum", ...rest }: DatumfeldProps) {
  const f = useFarben(), dunkel = useDunkel();
  const { benutzt } = use(Formularstand);
  const { borderColor, backgroundColor, minHeight, borderRadius } = StyleSheet.flatten(useFeldStil(rest.fehler)) ?? {};
  return (
    <Rahmen {...rest}>
      <input
        type={art === "zeit" ? "time" : "date"} aria-label={rest.label} aria-invalid={!!rest.fehler} value={wert ?? ""} onChange={(e) => { benutzt(); onWert(e.target.value || null); }}
        style={{ boxSizing: "border-box", width: "100%", minHeight: minHeight ?? undefined, padding: "0 14px", borderRadius, border: `2px solid ${String(borderColor)}`, background: String(backgroundColor), color: f.text, colorScheme: dunkel ? "dark" : "light", fontFamily: SCHRIFT[400], fontSize: 16 }}
      />
    </Rahmen>
  );
}
