import { StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, Line, Pattern, Rect } from "react-native-svg";
import { CircleAlert, CircleCheck, CircleHelp, Clock, type LucideIcon } from "lucide-react-native";
import { TEXTE, type Ampel } from "@oldtimer/shared";
import { SCHRIFT } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import { Txt } from "./txt";

const AMPEL: Record<Ampel, [LucideIcon, "ok" | "bald" | "faellig" | "text2"]> = {
  ok: [CircleCheck, "ok"], bald: [Clock, "bald"], faellig: [CircleAlert, "faellig"], unbekannt: [CircleHelp, "text2"],
};

/** Zustand immer mit Symbol und Wort, nie nur als Farbe. */
export function AmpelAnzeige({ ampel }: { ampel: Ampel }) {
  const f = useFarben();
  const [S, farbe] = AMPEL[ampel];
  return (
    <View style={s.ampel}>
      <S size={18} color={f[farbe]} />
      <Txt art="klein" farbe={farbe} style={s.fett}>{TEXTE.ampel[ampel]}</Txt>
    </View>
  );
}

/** Balkenanzeige aus Konzept.jpg: große Zahl, darunter zehn Balken, leere schraffiert. */
export function Balkenanzeige({ prozent, titel, style }: { prozent: number | null; titel: string; style?: StyleProp<ViewStyle> }) {
  const f = useFarben();
  // Die Spalte wächst mit der Schrift, aber nur bis 1,3: Darüber fehlt der Platz daneben.
  const mass = Math.min(Math.max(useWindowDimensions().fontScale, 1), 1.3);
  const voll = prozent == null ? 0 : Math.round(prozent / 10);
  return (
    <View
      accessible accessibilityRole={prozent == null ? "image" : "progressbar"} accessibilityLabel={prozent == null ? `${titel}: keine Angabe` : titel}
      accessibilityValue={prozent == null ? undefined : { min: 0, max: 100, now: prozent, text: `${prozent} Prozent` }}
      style={[s.anzeige, { width: 80 * mass }, style]}
    >
      <Txt art="titel" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}>{prozent == null ? "–" : `${prozent}%`}</Txt>
      <Txt art="mini" farbe="text2" style={s.titel}>{titel}</Txt>
      {Array.from({ length: 10 }, (_, i) => {
        const an = 10 - i <= voll;
        return (
          <View key={i} style={[s.balken, { width: !an && i === 0 ? "60%" : !an && i === 1 ? "80%" : "100%" }, an && { backgroundColor: f.akzentKraeftig }]}>
            {!an && (
              <Svg width="100%" height="100%">
                <Defs>
                  <Pattern id="schraffur" width={4} height={4} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <Line x1={0} y1={0} x2={0} y2={4} stroke={f.text2} strokeOpacity={0.55} strokeWidth={1.6} />
                  </Pattern>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#schraffur)" />
              </Svg>
            )}
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  ampel: { flexDirection: "row", alignItems: "center", gap: 6 },
  fett: { fontFamily: SCHRIFT[600] },
  anzeige: { alignItems: "center" },
  titel: { marginBottom: 10 },
  balken: { flexGrow: 1, flexBasis: 12, minHeight: 12, maxHeight: 24, marginBottom: 6, borderRadius: 12, overflow: "hidden" },
});
