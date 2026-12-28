import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { CloudOff, RotateCw, type LucideIcon } from "lucide-react-native";
import { RADIUS } from "@oldtimer/shared";
import { fehlerText } from "@oldtimer/shared/formular";
import { useFarben } from "@/lib/thema";
import { Karte, Kreis } from "./karte";
import { Knopf } from "./knopf";
import { Txt } from "./txt";

/** Platzhalter in der Form des späteren Inhalts. Größe kommt über style. */
export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const f = useFarben(), ruhig = useReducedMotion();
  return (
    <Animated.View
      accessible accessibilityLabel="Wird geladen"
      style={[s.skeleton, { backgroundColor: f.linie }, !ruhig && { animationName: { "50%": { opacity: 0.5 } }, animationDuration: "1.8s", animationIterationCount: "infinite" }, style]}
    />
  );
}

function Zustand({ symbol, titel, text, children, style }: { symbol: LucideIcon; titel: string; text: string; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Karte style={[s.zustand, style]}>
      <Kreis symbol={symbol} gross />
      <Txt art="abschnitt" ueberschrift style={s.titel}>{titel}</Txt>
      <Txt farbe="text2" style={s.mitte}>{text}</Txt>
      {children && <View style={s.aktion}>{children}</View>}
    </Karte>
  );
}

export const Leerzustand = ({ aktion, ...rest }: { symbol: LucideIcon; titel: string; text: string; aktion?: ReactNode; style?: StyleProp<ViewStyle> }) => <Zustand {...rest}>{aktion}</Zustand>;

export const Fehlerzustand = ({ fehler, erneut, style }: { fehler: unknown; erneut: () => unknown; style?: StyleProp<ViewStyle> }) => (
  <Zustand symbol={CloudOff} titel="Das konnte nicht geladen werden" text={fehlerText(fehler)} style={style}>
    <Knopf symbol={RotateCw} onPress={() => { erneut(); }}>Erneut versuchen</Knopf>
  </Zustand>
);

const s = StyleSheet.create({
  skeleton: { borderRadius: RADIUS.karte, borderCurve: "continuous" },
  zustand: { alignItems: "center", paddingVertical: 40 },
  titel: { marginTop: 16, textAlign: "center" },
  mitte: { marginTop: 4, textAlign: "center" },
  aktion: { marginTop: 20 },
});
