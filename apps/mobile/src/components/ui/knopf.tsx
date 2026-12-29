import { ActivityIndicator, Pressable, StyleSheet, View, useWindowDimensions, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { ChevronRight, type LucideIcon } from "lucide-react-native";
import { RADIUS } from "@oldtimer/shared";
import { SCHRIFT, TIPP } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import { useEinsatz } from "./karte";
import { Txt } from "./txt";

export type KnopfArt = "haupt" | "neben" | "still" | "gefahr" | "pille";

export function Knopf({ art = "haupt", symbol: S, nurSymbol, laedt, disabled, style, children, ...rest }: Omit<PressableProps, "children" | "style"> & {
  art?: KnopfArt;
  symbol?: LucideIcon;
  /** Zeigt nur das Symbol, `children` wird zur Beschriftung für Vorleseprogramme. */
  nurSymbol?: boolean;
  laedt?: boolean;
  style?: StyleProp<ViewStyle>;
  children: string;
}) {
  const f = useFarben(), einsatz = useEinsatz();
  // Bei großer Schrift brauchen die Wörter den Platz der Pfeile.
  const pfeile = useWindowDimensions().fontScale <= 1.2;
  const [grund, schrift] = {
    haupt: [f.text, f.hintergrund], neben: [einsatz, f.text], still: ["transparent", f.text], gefahr: [f.faellig, f.flaeche], pille: [f.leiste, f.aufLeiste],
  }[art] as [string, string];
  const aus = disabled || laedt;
  const zeichen = (farbe: string) => (laedt ? <ActivityIndicator size="small" color={farbe} /> : S ? <S size={20} color={farbe} style={s.symbol} /> : null);
  // Lange Beschriftungen brechen um, der Knopf wächst mit.
  const text = <Txt style={[art === "pille" ? s.pillenText : s.text, art === "pille" && !pfeile && s.ohnePfeile, { color: schrift }]} numberOfLines={2}>{children}</Txt>;

  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={children} accessibilityState={{ disabled: !!aus, busy: !!laedt }} disabled={aus}
      style={({ pressed }) => [s.knopf, art === "pille" && s.pille, nurSymbol && s.rund, { backgroundColor: grund, opacity: aus ? 0.5 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}
      {...rest}
    >
      {art === "pille" ? (
        <>
          <View style={[s.kreis, { backgroundColor: f.akzent }]}>{zeichen(f.aufAkzent)}</View>
          {text}
          {pfeile && <View style={s.pfeile}>{[0.3, 0.6, 1].map((o) => <ChevronRight key={o} size={20} color={schrift} opacity={o} style={s.pfeil} />)}</View>}
        </>
      ) : (
        <>
          {zeichen(schrift)}
          {!nurSymbol && text}
        </>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  knopf: { minHeight: TIPP, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 8, borderRadius: RADIUS.pille },
  rund: { width: TIPP, height: TIPP, paddingHorizontal: 0, paddingVertical: 0 },
  // Fester Radius wie im SchiebeKnopf: einzeilig eine Pille, zweizeilig bleibt die Rundung gleich.
  pille: { minHeight: 60, paddingHorizontal: 6, paddingVertical: 6, borderRadius: 30 },
  kreis: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  text: { flexShrink: 1, textAlign: "center", fontSize: 15, lineHeight: 20, fontFamily: SCHRIFT[600] },
  pillenText: { flex: 1, textAlign: "center", fontFamily: SCHRIFT[600] },
  pfeile: { flexDirection: "row", paddingRight: 14 },
  pfeil: { marginLeft: -10 },
  ohnePfeile: { paddingRight: 8 },
  // Die Browserfassung staucht Symbole sonst neben langen Texten.
  symbol: { flexShrink: 0 },
});
