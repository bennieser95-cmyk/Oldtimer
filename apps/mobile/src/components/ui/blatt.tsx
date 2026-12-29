import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Trash2, X } from "lucide-react-native";
import { RADIUS } from "@oldtimer/shared";
import { fehlerText } from "@oldtimer/shared/formular";
import { RAND } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import { AufKarte, useGross } from "./karte";
import { Knopf } from "./knopf";
import { Txt } from "./txt";

/**
 * Blatt von unten für kurze Auswahl und Rückfragen. Formulare sind eigene Bildschirme, siehe Formularseite.
 * `eingabe`: Das Blatt hat Textfelder und muss über der Tastatur bleiben.
 */
export function Blatt({ offen, onSchliessen, titel, eingabe, children }: { offen: boolean; onSchliessen: () => void; titel: string; eingabe?: boolean; children: ReactNode }) {
  const f = useFarben(), rand = useSafeAreaInsets(), { height } = useWindowDimensions(), gross = useGross();
  // Android meldet die Tastatur nicht an ein Modal (die Ereignisse kommen nur aus dem Fenster dahinter).
  // Darum dort oben anschlagen und so niedrig bleiben, dass die Tastatur darunter passt.
  const oben = eingabe && Platform.OS === "android";
  return (
    <Modal visible={offen} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent supportedOrientations={["portrait", "landscape"]} onRequestClose={onSchliessen}>
      <KeyboardAvoidingView behavior="padding" enabled={Platform.OS === "ios"} style={[s.hinten, { paddingTop: rand.top + 8 }, oben && s.anfang]}>
        <View accessibilityViewIsModal style={[s.blatt, gross && s.hoch, { backgroundColor: f.flaeche, paddingBottom: Math.max(rand.bottom, RAND) }, oben && [s.oben, { maxHeight: height * 0.52, paddingBottom: RAND }]]}>
          <View style={s.kopf}>
            <Txt art="abschnitt" ueberschrift style={s.titel}>{titel}</Txt>
            <AufKarte value><Knopf art="neben" symbol={X} nurSymbol onPress={onSchliessen}>Schließen</Knopf></AufKarte>
          </View>
          <AufKarte value>
            <ScrollView style={s.inhalt} bounces={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">{children}</ScrollView>
          </AufKarte>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Rückfrage vor dem Löschen. `aktion` darf fehlschlagen, die Meldung erscheint dann hier. */
export function Bestaetigung({ offen, onSchliessen, titel, text, knopf = "Löschen", neutral, aktion }: { offen: boolean; onSchliessen: () => void; titel: string; text: string; knopf?: string; /** Rückfrage ohne Löschen, z. B. vor einem Kauf. */ neutral?: boolean; aktion: () => Promise<unknown> }) {
  return <Blatt {...{ offen, onSchliessen, titel }}><Rueckfrage {...{ onSchliessen, text, knopf, neutral, aktion }} /></Blatt>;
}

function Rueckfrage({ onSchliessen, text, knopf, neutral, aktion }: { onSchliessen: () => void; text: string; knopf: string; neutral?: boolean; aktion: () => Promise<unknown> }) {
  const [laedt, setLaedt] = useState(false), [fehler, setFehler] = useState<string | null>(null);
  async function los() {
    setLaedt(true);
    setFehler(null);
    try {
      await aktion();
      onSchliessen();
    } catch (e) {
      setFehler(fehlerText(e));
      setLaedt(false);
    }
  }
  return (
    <View style={s.rueckfrage}>
      <Txt farbe="text2">{text}</Txt>
      {fehler && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive">{fehler}</Txt>}
      <Knopf art={neutral ? "haupt" : "gefahr"} symbol={neutral ? undefined : Trash2} laedt={laedt} onPress={los} style={s.knopf}>{knopf}</Knopf>
      <Knopf art="neben" onPress={onSchliessen} style={s.knopf}>Abbrechen</Knopf>
    </View>
  );
}

const s = StyleSheet.create({
  hinten: { flex: 1, justifyContent: "flex-end", alignItems: "center", backgroundColor: "rgba(14,14,12,0.5)" },
  anfang: { justifyContent: "flex-start", paddingHorizontal: 12 },
  oben: { borderRadius: RADIUS.karte },
  blatt: { flexShrink: 1, width: "100%", maxWidth: 560, maxHeight: "85%", borderTopLeftRadius: RADIUS.karte, borderTopRightRadius: RADIUS.karte, borderCurve: "continuous", paddingTop: 16 },
  // Bei großer Schrift zählt jede Zeile: bis unter die Statusleiste.
  hoch: { maxHeight: "100%" },
  kopf: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: RAND, paddingBottom: 8 },
  titel: { flex: 1 },
  inhalt: { flexGrow: 0, flexShrink: 1, paddingHorizontal: RAND },
  rueckfrage: { gap: 10 },
  knopf: { minHeight: 52 },
});
