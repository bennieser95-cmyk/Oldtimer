import { useMemo, useState, type ReactNode } from "react";
import { Alert, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { usePreventRemove, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, X } from "lucide-react-native";
import { Formularstand } from "@/lib/formularstand";
import { LEISTE_PLATZ, RAND, TIPP } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import { Knopf } from "./ui/knopf";
import { AufKarte } from "./ui/karte";
import { Txt } from "./ui/txt";

/** Runder Knopf links, Titel in der Mitte, runde Knöpfe rechts, wie in den Screenshots. */
export function Kopf({ titel, zurueck, aktionen }: { titel: string; zurueck?: boolean; aktionen?: ReactNode }) {
  const router = useRouter();
  return (
    <View style={s.kopf}>
      <View style={s.seite}>
        {zurueck && <Knopf art="neben" symbol={ArrowLeft} nurSymbol onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}>Zurück</Knopf>}
      </View>
      <Txt art="stark" ueberschrift numberOfLines={1} style={s.titel}>{titel}</Txt>
      <View style={[s.seite, s.rechts]}>{aktionen}</View>
    </View>
  );
}

/** Seite, die als Ganzes rollt. Lange Listen nehmen stattdessen FlatList mit `useListenrand()`. */
export function Bildschirm({ children, neuLaden, mitLeiste }: { children: ReactNode; neuLaden?: () => Promise<unknown>; mitLeiste?: boolean }) {
  const f = useFarben();
  const inhalt = useListenrand(mitLeiste);
  const [laedt, setLaedt] = useState(false);
  return (
    <ScrollView
      style={{ backgroundColor: f.hintergrund }} contentContainerStyle={inhalt} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
      refreshControl={neuLaden && <RefreshControl refreshing={laedt} tintColor={f.text2} onRefresh={() => { setLaedt(true); void neuLaden().finally(() => setLaedt(false)); }} />}
    >
      {children}
    </ScrollView>
  );
}

/** contentContainerStyle für ScrollView und FlatList: Ränder, Safe Area und Platz für die Leiste (`mitLeiste` in den Tabs). */
export function useListenrand(mitLeiste?: boolean) {
  const rand = useSafeAreaInsets();
  return { paddingTop: rand.top + 8, paddingHorizontal: RAND, paddingBottom: rand.bottom + (mitLeiste ? LEISTE_PLATZ + 16 : 24), gap: 16, flexGrow: 1 } as const;
}

/**
 * Bildschirm für ein Formular (Routen unter src/app/formular). Abbrechen und Speichern bleiben oben sichtbar,
 * die Tastatur schiebt das aktive Feld frei. Wurde etwas eingegeben, fragt sie vor dem Schließen nach.
 * `eingegeben`: Eingaben, die kein Feld sind, z. B. ein gewähltes Foto.
 */
export function Formularseite({ titel, formular, knopf = "Speichern", eingegeben, versteckt, children }: { titel: string; formular: { senden: () => Promise<void>; laedt: boolean; meldung: string | null }; knopf?: string; eingegeben?: boolean; /** Bleibt mit allen Eingaben bestehen, ist aber nicht zu sehen (Wechsel zwischen zwei Formularen). */ versteckt?: boolean; children: ReactNode }) {
  const f = useFarben(), rand = useSafeAreaInsets(), router = useRouter();
  const [benutzt, setBenutzt] = useState(false);
  // Während des Speicherns offen: Danach schließt das Formular selbst. Gilt für X, Wischen und die Zurück-Taste.
  const freigeben = usePreventRemove((benutzt || !!eingegeben) && !formular.laedt && !versteckt, ({ repeat }) => {
    const verwerfen = () => { freigeben(); setBenutzt(false); repeat(); };
    if (Platform.OS === "web") {
      if (window.confirm("Eingaben verwerfen?")) verwerfen();
      return;
    }
    Alert.alert("Eingaben verwerfen?", "Deine Änderungen sind noch nicht gespeichert.", [
      { text: "Weiter bearbeiten", style: "cancel" },
      { text: "Verwerfen", style: "destructive", onPress: verwerfen },
    ]);
  });
  const stand = useMemo(() => ({ benutzt: () => setBenutzt(true), freigeben: () => { freigeben(); setBenutzt(false); } }), [freigeben]);
  return (
    <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === "android"} style={[s.formular, { backgroundColor: f.flaeche, paddingTop: Math.max(rand.top, 16) }, versteckt && s.weg]}>
      <Formularstand value={stand}>
      <AufKarte value>
        <View style={[s.kopf, s.formularKopf]}>
          <Knopf art="neben" symbol={X} nurSymbol onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}>Abbrechen</Knopf>
          <Txt art="stark" ueberschrift numberOfLines={1} style={s.titel}>{titel}</Txt>
          <Knopf laedt={formular.laedt} onPress={formular.senden}>{knopf}</Knopf>
        </View>
        {formular.meldung && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive" style={s.meldung}>{formular.meldung}</Txt>}
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets contentContainerStyle={[s.felder, { paddingBottom: rand.bottom + 32 }]}>
          {children}
        </ScrollView>
      </AufKarte>
      </Formularstand>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  kopf: { minHeight: TIPP, flexDirection: "row", alignItems: "center", gap: 8 },
  seite: { flex: 1, flexDirection: "row", gap: 8 },
  rechts: { justifyContent: "flex-end" },
  titel: { flexShrink: 1, textAlign: "center" },
  formular: { flex: 1 },
  weg: { display: "none" },
  formularKopf: { justifyContent: "space-between", paddingHorizontal: RAND },
  meldung: { paddingHorizontal: RAND, paddingTop: 12 },
  felder: { gap: 16, paddingHorizontal: RAND, paddingTop: 20 },
});
