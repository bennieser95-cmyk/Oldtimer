import { useMemo, useState, type ReactNode } from "react";
import { Alert, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import { usePreventRemove, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, X } from "lucide-react-native";
import { Formularstand } from "@/lib/formularstand";
import { BREIT, INHALT_MAX, LEISTE_PLATZ, RAND, TIPP } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import { Knopf } from "./ui/knopf";
import { AufKarte } from "./ui/karte";
import { Txt } from "./ui/txt";

/** Runder Knopf links, Titel in der Mitte, runde Knöpfe rechts, wie in den Screenshots. */
export function Kopf({ titel, zurueck, aktionen }: { titel: string; zurueck?: boolean; aktionen?: ReactNode }) {
  const router = useRouter();
  return (
    <Kopfzeile
      titel={titel} rechts={aktionen}
      links={zurueck && <Knopf art="neben" symbol={ArrowLeft} nurSymbol onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}>Zurück</Knopf>}
    />
  );
}

/** Titel mittig zwischen den Knöpfen. Passt er dort nicht in eine Zeile, bekommt er darunter die ganze Breite und wird nie gekürzt. */
function Kopfzeile({ titel, links, rechts, style }: { titel: string; links?: ReactNode; rechts?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [breiten, setBreiten] = useState({ zeile: 0, titel: 0, rechts: 0 });
  const messen = (was: keyof typeof breiten) => (e: LayoutChangeEvent) => {
    const breite = e.nativeEvent.layout.width;
    setBreiten((alt) => (alt[was] === breite ? alt : { ...alt, [was]: breite }));
  };
  // Beide Seiten gleich breit, damit der Titel in der Mitte steht.
  const seite = Math.max(TIPP, breiten.rechts);
  const unten = breiten.zeile > 0 && breiten.titel > breiten.zeile - 2 * seite - 16;
  const text = <Txt art="stark" ueberschrift style={s.titel}>{titel}</Txt>;
  return (
    <View style={style}>
      <View style={s.kopf} onLayout={messen("zeile")}>
        {/* Steht der Titel darunter, braucht jede Seite nur ihre eigene Breite: So ragt auf 320 px nichts hinaus. */}
        <View style={[s.seite, !unten && { width: seite }]}>{links}</View>
        <View style={s.mitte}>{!unten && text}</View>
        <View style={[s.seite, s.rechts, !unten && { width: seite }]}>
          <View style={s.seite} onLayout={messen("rechts")}>{rechts}</View>
        </View>
      </View>
      {unten && <View style={s.darunter}>{text}</View>}
      {/* Unsichtbar, nur um die Breite des Titels zu messen. */}
      <View style={s.mass} aria-hidden>
        <Txt art="stark" onLayout={messen("titel")}>{titel}</Txt>
      </View>
    </View>
  );
}

/** Platz für zwei Spalten? Folgt dem Fenster, also auch Drehen und geteiltem Bildschirm. */
export const useBreit = () => useWindowDimensions().width >= BREIT;
const useSeitenrand = () => (useBreit() ? 32 : RAND);

/** Rahmen jeder Seite: Der Inhalt rollt erst unter Statusleiste und Kopf, nie dahinter. Für FlatList direkt benutzen. */
export function Seite({ kopf, children }: { kopf?: ReactNode; children: ReactNode }) {
  const f = useFarben(), rand = useSafeAreaInsets(), seite = useSeitenrand();
  return (
    <View style={[s.voll, { backgroundColor: f.hintergrund, paddingTop: rand.top }]}>
      {kopf && <View style={[s.fest, { paddingHorizontal: seite }]}>{kopf}</View>}
      {children}
    </View>
  );
}

/** Zwei Spalten auf breiten Fenstern, sonst alles untereinander. Der Aufbau bleibt gleich, damit beim Drehen keine Eingaben verloren gehen. */
export function Spalten({ links, rechts }: { links: ReactNode; rechts: ReactNode }) {
  const breit = useBreit();
  return (
    <View style={breit ? s.nebeneinander : s.spalte}>
      <View style={[s.spalte, breit && s.haelfte]}>{links}</View>
      <View style={[s.spalte, breit && s.haelfte]}>{rechts}</View>
    </View>
  );
}

/** Seite, die als Ganzes rollt. `kopf` bleibt oben stehen. Lange Listen nehmen stattdessen `Seite` und FlatList mit `useListenrand()`. */
export function Bildschirm({ kopf, children, neuLaden, mitLeiste }: { kopf?: ReactNode; children: ReactNode; neuLaden?: () => Promise<unknown>; mitLeiste?: boolean }) {
  const f = useFarben();
  const inhalt = useListenrand(mitLeiste);
  const [laedt, setLaedt] = useState(false);
  return (
    <Seite kopf={kopf}>
      <ScrollView
        contentContainerStyle={inhalt} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets
        refreshControl={neuLaden && <RefreshControl refreshing={laedt} tintColor={f.text2} onRefresh={() => { setLaedt(true); void neuLaden().finally(() => setLaedt(false)); }} />}
      >
        {children}
      </ScrollView>
    </Seite>
  );
}

/** contentContainerStyle für ScrollView und FlatList: Ränder, größte Breite und Platz für die Leiste (`mitLeiste` in den Tabs). */
export function useListenrand(mitLeiste?: boolean) {
  const rand = useSafeAreaInsets(), seite = useSeitenrand();
  return { width: "100%", maxWidth: INHALT_MAX, alignSelf: "center", paddingTop: 8, paddingHorizontal: seite, paddingBottom: rand.bottom + (mitLeiste ? LEISTE_PLATZ + 16 : 24), gap: 16, flexGrow: 1 } as const;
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
    <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === "android"} style={[s.formular, { backgroundColor: f.flaeche, paddingTop: Math.max(rand.top + 8, 16) }, versteckt && s.weg]}>
      <Formularstand value={stand}>
      <AufKarte value>
        <Kopfzeile
          titel={titel} style={[s.mittig, s.formularKopf]}
          links={<Knopf art="neben" symbol={X} nurSymbol onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}>Abbrechen</Knopf>}
          rechts={<Knopf laedt={formular.laedt} onPress={formular.senden}>{knopf}</Knopf>}
        />
        {formular.meldung && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive" style={[s.mittig, s.meldung]}>{formular.meldung}</Txt>}
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets contentContainerStyle={[s.mittig, s.felder, { paddingBottom: rand.bottom + 32 }]}>
          {children}
        </ScrollView>
      </AufKarte>
      </Formularstand>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  voll: { flex: 1 },
  fest: { width: "100%", maxWidth: INHALT_MAX, alignSelf: "center", paddingTop: 8, paddingBottom: 8 },
  spalte: { gap: 16 },
  nebeneinander: { flexDirection: "row", alignItems: "flex-start", gap: 24 },
  haelfte: { flex: 1 },
  kopf: { minHeight: TIPP, flexDirection: "row", alignItems: "center", gap: 8 },
  seite: { flexDirection: "row", gap: 8 },
  rechts: { justifyContent: "flex-end" },
  mitte: { flex: 1 },
  titel: { textAlign: "center" },
  darunter: { marginTop: 8, marginBottom: 4 },
  mass: { position: "absolute", top: 0, left: 0, right: 0, alignItems: "flex-start", opacity: 0, pointerEvents: "none" },
  formular: { flex: 1 },
  weg: { display: "none" },
  mittig: { width: "100%", maxWidth: 640 + 2 * RAND, alignSelf: "center" },
  formularKopf: { paddingHorizontal: RAND, paddingBottom: 8 },
  meldung: { paddingHorizontal: RAND, paddingTop: 12 },
  felder: { gap: 16, paddingHorizontal: RAND, paddingTop: 12 },
});
