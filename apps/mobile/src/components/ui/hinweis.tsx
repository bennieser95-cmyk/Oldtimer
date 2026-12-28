import { useEffect } from "react";
import { AccessibilityInfo, Platform, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";
import { CircleAlert, CircleCheck } from "lucide-react-native";
import { RADIUS } from "@oldtimer/shared";
import { useHinweise } from "@oldtimer/shared/hinweis";
import { LEISTE_PLATZ, RAND } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import { Txt } from "./txt";

/** Sitzt einmal in der Wurzel. Auslösen mit hinweis("Gespeichert") aus @oldtimer/shared/hinweis. */
export function Hinweise() {
  const liste = useHinweise(), f = useFarben(), rand = useSafeAreaInsets();
  const letzter = liste.at(-1);
  useEffect(() => {
    // iOS kennt accessibilityLiveRegion nicht.
    if (letzter && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(letzter.text);
  }, [letzter]);
  const stapel = (
    <View accessibilityLiveRegion="polite" style={[s.stapel, { bottom: LEISTE_PLATZ + rand.bottom }]}>
      {liste.map((h) => {
        const S = h.art === "ok" ? CircleCheck : CircleAlert;
        return (
          <Animated.View key={h.id} entering={FadeInDown.duration(200)} exiting={FadeOut.duration(150)} style={[s.hinweis, { backgroundColor: f.leiste }]}>
            <S size={20} color={f.akzent} style={{ flexShrink: 0 }} />
            <Txt art="klein" farbe="aufLeiste" style={s.text}>{h.text}</Txt>
          </Animated.View>
        );
      })}
    </View>
  );
  // iOS legt Formulare als eigenes Fenster über alles, ohne Overlay wären Hinweise dahinter.
  return Platform.OS === "ios" ? liste.length > 0 && <FullWindowOverlay unstable_accessibilityContainerViewIsModal={false}>{stapel}</FullWindowOverlay> : stapel;
}

const s = StyleSheet.create({
  stapel: { position: "absolute", left: RAND, right: RAND, alignItems: "center", gap: 8, pointerEvents: "none" },
  hinweis: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingLeft: 16, paddingRight: 20, borderRadius: RADIUS.karte, boxShadow: "0 6px 20px rgba(14,14,12,0.2)" },
  text: { flexShrink: 1 },
});
