/** Teile der Beleg-Prüfung: was die Formulare dafür brauchen, und das Belegbild zum Vergrößern. */
import { useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X, ZoomIn } from "lucide-react-native";
import { RADIUS, type Beleg } from "@oldtimer/shared";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { RAND } from "@/lib/masse";
import { useFarben } from "@/lib/thema";

type Stand<T> = [T, (wert: T) => void];

export type BelegModus = {
  werte: Beleg;
  /** Gemeinsam für Tankung und Kosten, damit beim Wechsel nichts verloren geht. */
  datum: Stand<string | null>;
  euro: Stand<number | null>;
  auto: Stand<string | null>;
  /** Steht über den Feldern. Während des Speicherns ohne Wechsel. */
  oben: (speichert: boolean) => ReactNode;
  versteckt: boolean;
  /** Der Eintrag ist gespeichert, jetzt fehlt nur noch das Bild. */
  gespeichert: (fahrzeugId: string, titel: string) => void;
};

export const nichtErkannt = (beleg: BelegModus | undefined, feld: keyof Beleg, wert: unknown) =>
  beleg && beleg.werte[feld] === null && wert == null ? "Nicht erkannt" : undefined;

export function Belegbild({ uri }: { uri: string }) {
  const f = useFarben(), rand = useSafeAreaInsets(), { width, height } = useWindowDimensions();
  const [gross, setGross] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="imagebutton" accessibilityLabel="Beleg vergrößern" onPress={() => setGross(true)} style={[s.klein, { backgroundColor: f.flaeche2 }]}>
        <Image source={{ uri }} contentFit="contain" style={StyleSheet.absoluteFill} />
        <View style={[s.lupe, { backgroundColor: f.leiste }]}><ZoomIn size={20} color={f.aufLeiste} /></View>
      </Pressable>
      <Modal visible={gross} animationType="fade" statusBarTranslucent navigationBarTranslucent supportedOrientations={["portrait", "landscape"]} onRequestClose={() => setGross(false)}>
        <View accessibilityViewIsModal style={[s.voll, { backgroundColor: f.hintergrund, paddingTop: Math.max(rand.top + 8, 16), paddingBottom: rand.bottom }]}>
          <View style={s.kopf}>
            <Knopf art="neben" symbol={X} nurSymbol onPress={() => setGross(false)}>Schließen</Knopf>
            <Txt art="stark">Beleg</Txt>
            <View style={s.platz} />
          </View>
          {/* Auf dem iPhone mit zwei Fingern weiter vergrößerbar. */}
          <ScrollView maximumZoomScale={5} minimumZoomScale={1} centerContent contentContainerStyle={s.mitte}>
            <Image source={{ uri }} contentFit="contain" accessible accessibilityLabel="Dein Beleg" style={{ width, height: height - rand.top - rand.bottom - 88 }} />
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  klein: { height: 200, borderRadius: RADIUS.feld, overflow: "hidden" },
  lupe: { position: "absolute", right: 12, bottom: 12, width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  voll: { flex: 1 },
  kopf: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: RAND, paddingBottom: 12 },
  platz: { width: 44 },
  mitte: { flexGrow: 1, justifyContent: "center" },
});
