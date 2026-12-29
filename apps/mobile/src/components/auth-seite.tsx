import { useEffect, useState, type ReactNode } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Link, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyRound } from "lucide-react-native";
import { RAND, TIPP } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import type { useFormular } from "@oldtimer/shared/formular";
import { Seite, useBreit } from "./bildschirm";
import { Marke, Silhouette } from "./marke";
import { Knopf } from "./ui/knopf";
import { SchiebeKnopf } from "./ui/schiebeknopf";
import { Txt } from "./ui/txt";

export function AuthSeite({ titel, text, formular, knopf, schieben, children, fuss }: { titel: string; text: string; formular?: ReturnType<typeof useFormular>; knopf?: string; /** Text für den Schieber. Ohne ihn erscheint ein normaler Knopf. */ schieben?: string; children?: ReactNode; fuss?: ReactNode }) {
  const f = useFarben(), rand = useSafeAreaInsets(), breit = useBreit();
  const { height, fontScale } = useWindowDimensions();
  const [platz, setPlatz] = useState(0);
  const tastatur = useAndroidTastatur();
  // Wenig Höhe oder große Schrift: Die Felder gehen vor.
  const mitWagen = height >= 700 && fontScale <= 1.2;
  const aktion = formular && knopf && (
    <>
      {formular.meldung && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive">{formular.meldung}</Txt>}
      {schieben
        ? <SchiebeKnopf label={knopf} symbol={KeyRound} laedt={formular.laedt} onFertig={formular.senden}>{schieben}</SchiebeKnopf>
        : <Knopf art="pille" symbol={KeyRound} laedt={formular.laedt} onPress={formular.senden}>{knopf}</Knopf>}
    </>
  );
  return (
    <Seite>
      <View style={[s.spalte, s.kopf]}><Marke /></View>
      <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === "android"} style={s.voll}>
        <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={[s.spalte, s.inhalt, breit && s.mittig, { paddingBottom: aktion && !breit ? 8 : rand.bottom + 24 }]}>
          {/* Schmal nimmt der Wagen nur den Platz, der übrig bleibt. Breit hat er eine feste Größe, damit der Block mittig steht. */}
          {mitWagen && (
            <View style={breit ? s.wagenBreit : s.wagen} onLayout={(e) => setPlatz(e.nativeEvent.layout.height)}>
              <Silhouette breite={Math.min(360, breit ? height * 0.3 : (platz * 299) / 93)} farbe={f.akzent} />
            </View>
          )}
          <View>
            <Txt art="anzeige" ueberschrift>{titel}</Txt>
            <Txt farbe="text2" style={s.text}>{text}</Txt>
          </View>
          {children}
          {breit && aktion && <View style={s.unten}>{aktion}</View>}
          {fuss}
        </ScrollView>
        {/* Schmal fest unter dem Rollbereich: vom ersten Anzeigen an über der Systemleiste. */}
        {!breit && aktion && <View style={[s.spalte, s.unten, { paddingBottom: tastatur ? 8 : Math.max(rand.bottom, 8) + 8 }]}>{aktion}</View>}
      </KeyboardAvoidingView>
    </Seite>
  );
}

/** Android: Über der offenen Tastatur braucht der Knopf keinen Abstand zur Systemleiste. */
function useAndroidTastatur() {
  const [offen, setOffen] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const auf = Keyboard.addListener("keyboardDidShow", () => setOffen(true));
    const zu = Keyboard.addListener("keyboardDidHide", () => setOffen(false));
    return () => { auf.remove(); zu.remove(); };
  }, []);
  return offen;
}

/** Textverweis mit voller Tippfläche. */
export function Verweis({ href, vor, children }: { href: Href; vor?: string; children: string }) {
  return (
    <View style={s.verweis}>
      {vor && <Txt art="klein" farbe="text2">{vor}</Txt>}
      <Link href={href} replace style={s.link}><Txt art="klein" style={s.unterstrichen}>{children}</Txt></Link>
    </View>
  );
}

const s = StyleSheet.create({
  voll: { flex: 1 },
  spalte: { width: "100%", maxWidth: 480, alignSelf: "center", paddingHorizontal: RAND },
  kopf: { paddingTop: 16, paddingBottom: 8 },
  inhalt: { flexGrow: 1, paddingTop: 8, gap: 16 },
  unten: { paddingTop: 8, gap: 8 },
  mittig: { justifyContent: "center" },
  // Ragt auf schmalen Fenstern rechts aus dem Bild, wie das Motorrad in Konzept.jpg. Auf breiten ganz und mittig.
  wagen: { flexGrow: 1, flexBasis: 0, minHeight: 60, justifyContent: "center", overflow: "hidden", marginRight: -120 },
  wagenBreit: { alignItems: "center" },
  text: { marginTop: 6 },
  verweis: { minHeight: TIPP, flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6 },
  link: { paddingVertical: 12 },
  unterstrichen: { textDecorationLine: "underline" },
});
