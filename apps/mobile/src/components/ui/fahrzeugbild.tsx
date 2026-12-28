import { useState } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { RADIUS, type Bild, type Fahrzeug } from "@oldtimer/shared";
import { useApi } from "@oldtimer/shared/hooks";
import { useFarben } from "@/lib/thema";
import { Silhouette } from "../marke";

/** Foto formatfüllend im runden Rahmen, sonst die Silhouette. Das Seitenverhältnis kommt über style (aspectRatio). */
export function Fahrzeugbild({ fahrzeug, bild = fahrzeug.bilder[0], breite = 1000, style }: {
  fahrzeug: Pick<Fahrzeug, "marke" | "modell" | "bilder">;
  bild?: Bild;
  /** 400 für kleine Vorschaubilder, 1000 für Karten, 2000 für Vollbild. */
  breite?: 400 | 1000 | 2000;
  style?: StyleProp<ViewStyle>;
}) {
  const api = useApi(), f = useFarben();
  const [kaputt, setKaputt] = useState<string>();
  const name = `${fahrzeug.marke} ${fahrzeug.modell}`;
  const rahmen = [s.rahmen, { backgroundColor: f.flaeche2 }, style];
  if (!bild || kaputt === bild.id)
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={bild ? `Foto von ${name} konnte nicht geladen werden` : `${name}, noch ohne Foto`} style={[rahmen, s.mitte]}>
        <View style={s.blass}><Silhouette breite="100%" farbe={f.text2} /></View>
      </View>
    );
  // Mit Kopfzeilen lädt expo-image im Browser über fetch, und das ohne Cookie.
  const headers = Platform.OS === "web" ? undefined : api.kopf();
  return (
    <View style={rahmen}>
      <Image source={{ uri: api.bildUrl(bild.id, breite), headers }} recyclingKey={bild.id} contentFit="cover" transition={120} accessible accessibilityLabel={name} onError={() => setKaputt(bild.id)} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const s = StyleSheet.create({
  rahmen: { overflow: "hidden", borderRadius: RADIUS.karte, borderCurve: "continuous" },
  mitte: { alignItems: "center", justifyContent: "center" },
  blass: { width: "60%", opacity: 0.45 },
});
