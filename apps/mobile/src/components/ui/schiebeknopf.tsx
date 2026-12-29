import { useState } from "react";
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { ChevronRight, type LucideIcon } from "lucide-react-native";
import { SCHRIFT } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import { Txt } from "./txt";

// Feste Radien statt voller Rundung: Bei zwei Zeilen ragt das Grün sonst links aus der schwarzen Pille.
const KREIS = 48, INNEN = 6, RUND = KREIS / 2;

/** Schwarze Pille: Der grüne Kreis wird nach rechts geschoben und füllt sie dabei. Vorleseprogramme lösen sie wie einen Knopf aus. */
export function SchiebeKnopf({ label, symbol: S, laedt, onFertig, children }: { label: string; symbol: LucideIcon; laedt: boolean; onFertig: () => Promise<unknown>; children: string }) {
  const f = useFarben();
  // Bei großer Schrift brauchen die Wörter den Platz der Pfeile.
  const pfeile = useWindowDimensions().fontScale <= 1.2;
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

  const zeile = (farbe: string, lage?: { width: number; flex: number }) => (
    <View style={[s.zeile, lage]}>
      {/* Ohne Zeilengrenze: Lieber dreizeilig als abgeschnitten. */}
      <Txt style={[s.text, { color: farbe }]}>{children}</Txt>
      {pfeile && <View style={s.pfeile}>{[0.3, 0.6, 1].map((o) => <ChevronRight key={o} size={20} color={farbe} opacity={o} style={s.pfeil} />)}</View>}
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
            {/* Volle Bahnbreite, damit der Umbruch gleich bleibt. */}
            {breite > 0 && zeile(f.aufAkzent, { width: breite, flex: 1 })}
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
  pille: { padding: INNEN, borderRadius: RUND + INNEN },
  // Die helle Zeile bestimmt die Höhe: mindestens der Kreis, mit zwei Zeilen Text mehr.
  bahn: { minHeight: KREIS },
  zeile: { minHeight: KREIS, flexDirection: "row", alignItems: "center", paddingLeft: KREIS, paddingVertical: 4 },
  text: { flex: 1, textAlign: "center", paddingHorizontal: 4, fontFamily: SCHRIFT[600] },
  pfeile: { flexDirection: "row", paddingRight: 14 },
  pfeil: { marginLeft: -10 },
  fuellung: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: RUND, overflow: "hidden" },
  kreis: { position: "absolute", right: 0, top: 0, bottom: 0, width: KREIS, borderRadius: RUND, alignItems: "center", justifyContent: "center" },
});
