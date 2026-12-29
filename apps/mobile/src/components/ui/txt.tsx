import { Text, type TextProps } from "react-native";
import { TEXTART } from "@/lib/masse";
import { useFarben, type Farben } from "@/lib/thema";

/** Jeder Text der App. `farbe` ist ein Name aus FARBEN, Überschriften bekommen `ueberschrift`. */
export function Txt({ art = "text", farbe = "text", ueberschrift, style, ...rest }: TextProps & { art?: keyof typeof TEXTART; farbe?: keyof Farben; ueberschrift?: boolean }) {
  const f = useFarben();
  // `anzeige` wächst weniger: „Willkommen“ muss bei 320 px Breite (280 px Inhalt) in eine Zeile passen.
  return <Text maxFontSizeMultiplier={art === "anzeige" ? 1.2 : 1.6} accessibilityRole={ueberschrift ? "header" : undefined} style={[TEXTART[art], { color: f[farbe] }, style]} {...rest} />;
}
