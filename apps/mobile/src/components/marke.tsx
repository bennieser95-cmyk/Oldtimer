import { StyleSheet, View, type DimensionValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { APP_NAME } from "@oldtimer/shared";
import { useFarben } from "@/lib/thema";
import { Txt } from "./ui/txt";

// Eigene Zeichnung, dieselbe wie in assets/symbole.mjs.
const PFAD =
  "M20 84C12 82 9 73 12 64C15 55 29 51 46 49C70 46 96 45 118 44C129 32 143 21 161 18C183 14 207 18 228 30C240 37 250 42 262 44C280 46 297 50 303 60C308 69 306 80 298 84L277 84A27 27 0 0 0 223 84L99 84A27 27 0 0 0 45 84ZM131 44L180 44L180 24.5C158 23 143 31 131 44ZM186 44L236 44C221 31 205 25 186 24.5ZM72 63A21 21 0 1 0 72 105A21 21 0 1 0 72 63ZM72 72A12 12 0 1 1 72 96A12 12 0 1 1 72 72ZM250 63A21 21 0 1 0 250 105A21 21 0 1 0 250 63ZM250 72A12 12 0 1 1 250 96A12 12 0 1 1 250 72ZM72 79A5 5 0 1 0 72 89A5 5 0 1 0 72 79ZM250 79A5 5 0 1 0 250 89A5 5 0 1 0 250 79Z";

/** Neutrale Silhouette, die Höhe folgt aus der Breite. */
export function Silhouette({ breite, farbe }: { breite: DimensionValue; farbe: string }) {
  return <View style={{ width: breite, aspectRatio: 299 / 93 }}><Svg width="100%" height="100%" viewBox="8 14 299 93"><Path d={PFAD} fill={farbe} fillRule="evenodd" /></Svg></View>;
}

export function Marke() {
  const f = useFarben();
  return (
    <View style={s.marke}>
      <View style={[s.kreis, { backgroundColor: f.akzent }]}><Silhouette breite={30} farbe={f.aufAkzent} /></View>
      <Txt art="stark">{APP_NAME}</Txt>
    </View>
  );
}

const s = StyleSheet.create({
  marke: { flexDirection: "row", alignItems: "center", gap: 12 },
  kreis: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
