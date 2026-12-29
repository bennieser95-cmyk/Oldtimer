import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { RADIUS } from "@oldtimer/shared";
import { TIPP } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import { useEinsatz, useGross } from "./karte";
import { Txt } from "./txt";

/** Zwei bis drei Möglichkeiten nebeneinander, z. B. Marke | Kennzeichen. */
export function Segment<W extends string>({ label, optionen, wert, onWert, style }: { label: string; optionen: Readonly<Record<W, string>>; wert: W; onWert: (wert: W) => void; style?: StyleProp<ViewStyle> }) {
  const f = useFarben(), einsatz = useEinsatz(), gross = useGross();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[s.segment, gross && s.umbrechen, { backgroundColor: einsatz }, style]}>
      {(Object.entries(optionen) as [W, string][]).map(([w, text]) => {
        const an = w === wert;
        return (
          <Pressable key={w} accessibilityRole="radio" accessibilityState={{ checked: an }} onPress={() => onWert(w)} style={({ pressed }) => [s.teil, gross && s.teilGross, an && { backgroundColor: f.text }, pressed && s.gedrueckt]}>
            <Txt art="klein" farbe={an ? "hintergrund" : "text2"} numberOfLines={gross ? undefined : 1} style={s.text}>{text}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Kleine Pille. Mit `onPress` ein Filter (an/aus), ohne nur eine Angabe wie „57.300 km“. */
export function Chip({ symbol: S, aktiv, onPress, children }: { symbol?: LucideIcon; aktiv?: boolean; onPress?: () => void; children: ReactNode }) {
  const f = useFarben(), einsatz = useEinsatz();
  const inhalt = <>{S && <S size={16} color={aktiv ? f.hintergrund : f.text} />}<Txt art="klein" farbe={aktiv ? "hintergrund" : "text"} style={s.text}>{children}</Txt></>;
  if (!onPress) return <View style={[s.chip, { backgroundColor: einsatz }]}>{inhalt}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!aktiv }} onPress={onPress} style={({ pressed }) => [s.chip, s.filter, { backgroundColor: aktiv ? f.text : einsatz }, pressed && s.gedrueckt]}>
      {inhalt}
    </Pressable>
  );
}

const s = StyleSheet.create({
  segment: { flexDirection: "row", padding: 4, borderRadius: RADIUS.pille },
  teil: { flex: 1, minHeight: TIPP, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, borderRadius: RADIUS.pille },
  // Große Schrift: so breit wie das Wort, und wenn es nicht reicht, in eine zweite Zeile.
  umbrechen: { flexWrap: "wrap" },
  teilGross: { flexGrow: 1, flexShrink: 1, flexBasis: "auto", paddingHorizontal: 8 },
  text: { flexShrink: 1, textAlign: "center" },
  chip: { minHeight: 36, flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 8, paddingHorizontal: 16, borderRadius: RADIUS.pille },
  filter: { minHeight: TIPP },
  gedrueckt: { opacity: 0.7 },
});
