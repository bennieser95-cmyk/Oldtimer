import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { ChevronRight, type LucideIcon } from "lucide-react-native";
import { RADIUS } from "@oldtimer/shared";
import { SCHRIFT } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import { Txt } from "./txt";

const KREIS = 48, INNEN = 6;

/** Schwarze Pille: Der grüne Kreis wird nach rechts geschoben und füllt sie dabei. Vorleseprogramme lösen sie wie einen Knopf aus. */
export function SchiebeKnopf({ label, symbol: S, laedt, onFertig, children }: { label: string; symbol: LucideIcon; laedt: boolean; onFertig: () => Promise<unknown>; children: string }) {
  const f = useFarben();
  const [breite, setBreite] = useState(0);
  const weg = useSharedValue(0), ende = Math.max(0, breite - KREIS);

  async function ausloesen() {
    await onFertig();
    // Klappt die Anmeldung, wechselt in dieser Zeit die Seite, und der Kreis springt nicht sichtbar zurück.
    weg.set(withDelay(250, withTiming(0, { duration: 180 })));
  }

  const ziehen = usePanGesture({
    enabled: !laedt && ende > 0,
    // Senkrechtes Wischen bleibt beim Scrollen.
    activeOffsetX: 4,
    failOffsetY: [-16, 16],
    onUpdate: (e) => {
      "worklet";
      weg.set(Math.min(ende, Math.max(0, e.translationX)));
    },
    onDeactivate: (e) => {
      "worklet";
      const fertig = !e.canceled && weg.get() >= ende * 0.9;
      weg.set(withTiming(fertig ? ende : 0, { duration: 180 }));
      if (fertig) scheduleOnRN(ausloesen);
    },
  });
  const fuellung = useAnimatedStyle(() => ({ width: KREIS + weg.get() }));

  const zeile = (farbe: string) => (
    <View style={[s.zeile, { width: breite }]}>
      <Txt numberOfLines={1} style={[s.text, { color: farbe }]}>{children}</Txt>
      <View style={s.pfeile}>{[0.3, 0.6, 1].map((o) => <ChevronRight key={o} size={20} color={farbe} opacity={o} style={s.pfeil} />)}</View>
    </View>
  );

  return (
    <GestureDetector gesture={ziehen}>
      <View
        accessible accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: laedt, busy: laedt }}
        accessibilityActions={[{ name: "activate" }]} onAccessibilityAction={() => { if (!laedt) void onFertig(); }}
        style={[s.pille, { backgroundColor: f.leiste }]}
      >
        <View style={s.bahn} onLayout={(e) => setBreite(e.nativeEvent.layout.width)}>
          {zeile(f.aufLeiste)}
          {/* Dieselbe Zeile in dunkler Schrift, sichtbar nur, soweit das Grün reicht. */}
          <Animated.View style={[s.fuellung, { backgroundColor: f.akzent }, fuellung]}>
            {zeile(f.aufAkzent)}
            <View style={[s.kreis, { backgroundColor: f.akzent }]}>
              {laedt ? <ActivityIndicator size="small" color={f.aufAkzent} /> : <S size={20} color={f.aufAkzent} />}
            </View>
          </Animated.View>
        </View>
      </View>
    </GestureDetector>
  );
}

const s = StyleSheet.create({
  pille: { padding: INNEN, borderRadius: RADIUS.pille },
  bahn: { height: KREIS },
  zeile: { position: "absolute", left: 0, top: 0, height: KREIS, flexDirection: "row", alignItems: "center", paddingLeft: KREIS },
  text: { flex: 1, textAlign: "center", fontFamily: SCHRIFT[600] },
  pfeile: { flexDirection: "row", paddingRight: 14 },
  pfeil: { marginLeft: -10 },
  fuellung: { height: KREIS, borderRadius: KREIS / 2, overflow: "hidden" },
  kreis: { position: "absolute", right: 0, width: KREIS, height: KREIS, borderRadius: KREIS / 2, alignItems: "center", justifyContent: "center" },
});
