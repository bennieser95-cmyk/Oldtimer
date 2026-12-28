import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Link, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyRound } from "lucide-react-native";
import { RAND, TIPP } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import type { useFormular } from "@oldtimer/shared/formular";
import { Marke, Silhouette } from "./marke";
import { Knopf } from "./ui/knopf";
import { SchiebeKnopf } from "./ui/schiebeknopf";
import { Txt } from "./ui/txt";

export function AuthSeite({ titel, text, formular, knopf, schieben, children, fuss }: { titel: string; text: string; formular?: ReturnType<typeof useFormular>; knopf?: string; /** Text für den Schieber. Ohne ihn erscheint ein normaler Knopf. */ schieben?: string; children?: ReactNode; fuss?: ReactNode }) {
  const f = useFarben(), rand = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === "android"} style={[s.seite, { backgroundColor: f.hintergrund }]}>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={[s.inhalt, { paddingTop: rand.top + 16, paddingBottom: rand.bottom + 24 }]}>
        <Marke />
        <View style={s.wagen}><Silhouette breite={360} farbe={f.akzent} /></View>
        <View>
          <Txt art="anzeige" ueberschrift>{titel}</Txt>
          <Txt farbe="text2" style={s.text}>{text}</Txt>
        </View>
        {children}
        {formular?.meldung && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive">{formular.meldung}</Txt>}
        {formular && knopf && (schieben
          ? <SchiebeKnopf label={knopf} symbol={KeyRound} laedt={formular.laedt} onFertig={formular.senden}>{schieben}</SchiebeKnopf>
          : <Knopf art="pille" symbol={KeyRound} laedt={formular.laedt} onPress={formular.senden}>{knopf}</Knopf>)}
        {fuss}
      </ScrollView>
    </KeyboardAvoidingView>
  );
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
  seite: { flex: 1 },
  inhalt: { flexGrow: 1, width: "100%", maxWidth: 480, alignSelf: "center", paddingHorizontal: RAND, gap: 16 },
  // Ragt rechts aus dem Bild, wie das Motorrad in Konzept.jpg.
  wagen: { flexGrow: 1, minHeight: 150, justifyContent: "center", marginRight: -120, overflow: "hidden" },
  text: { marginTop: 6 },
  verweis: { minHeight: TIPP, flexDirection: "row", alignItems: "center", gap: 6 },
  link: { paddingVertical: 12 },
  unterstrichen: { textDecorationLine: "underline" },
});
