import { useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Camera, CircleAlert, Images, RotateCw } from "lucide-react-native";
import { type Beleg } from "@oldtimer/shared";
import { useBelegLesen, useDokumentNeu } from "@oldtimer/shared/hooks";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Formularseite } from "@/components/bildschirm";
import { Belegbild } from "@/components/eintraege/beleg";
import { useSchliessen } from "@/components/eintraege/gemeinsam";
import { Segment } from "@/components/ui/auswahl";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { alsJpegMitVorschau, ausGalerie, ausKamera, type Foto } from "@/lib/bildauswahl";
import { useFarben } from "@/lib/thema";
import { Felder as KostenFelder } from "./kosten";
import { Felder as TankungFelder } from "./tankung";

/** Kleiner darf das Bild nicht werden, sonst wird kleine Schrift unlesbar. */
const LANGE_KANTE = 2500;
const LEER: Beleg = { datum: null, betragCent: null, art: null, liter: null };

type Bild = Awaited<ReturnType<typeof alsJpegMitVorschau>>;
type Ablage = { fahrzeugId: string; titel: string; datei: Bild["datei"] };

/** „Beleg scannen“: Bild wählen, lesen lassen, prüfen, speichern. Gespeichert wird erst beim Bestätigen. */
export default function BelegScannen() {
  const { fahrzeugId } = useLocalSearchParams<{ fahrzeugId?: string }>();
  const f = useFarben(), schliessen = useSchliessen();
  const lesen = useBelegLesen(), dokument = useDokumentNeu();
  const [bild, setBild] = useState<Bild | null>(null);
  const [bereitet, setBereitet] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [selbst, setSelbst] = useState(false);
  /** Gesetzt, sobald der Eintrag gespeichert ist. Dann gibt es kein Formular mehr, also auch keinen zweiten Eintrag. */
  const [ablage, setAblage] = useState<Ablage | null>(null);

  async function waehlen(holen: () => Promise<Foto[]>) {
    const [foto] = await holen();
    if (!foto) return;
    setProblem(null);
    setSelbst(false);
    lesen.reset();
    setBereitet(true);
    try {
      const neu = await alsJpegMitVorschau(foto, LANGE_KANTE);
      setBild(neu);
      lesen.mutate(neu.datei);
    } catch {
      setProblem("Das Bild konnte nicht gelesen werden. Bitte ein anderes wählen.");
    }
    setBereitet(false);
  }
  const abbrechen = () => { lesen.reset(); setBild(null); }; // Eine noch laufende Antwort wird verworfen.

  function ablegen(wohin: Ablage) {
    setAblage(wohin);
    dokument
      .mutateAsync({ ...wohin, art: "rechnung" })
      .then(() => { hinweis("Gespeichert, mit Beleg"); schliessen(); }, () => {});
  }

  if (ablage)
    return (
      <Formularseite titel="Beleg ablegen" knopf="Schließen" formular={{ senden: async () => schliessen(), laedt: dokument.isPending, meldung: null }}>
        {dokument.isError ? (
          <>
            <View style={s.zeile} accessibilityLiveRegion="assertive">
              <CircleAlert size={24} color={f.faellig} />
              <View style={s.fuellt}>
                <Txt art="stark">Der Eintrag ist gespeichert. Das Bild noch nicht.</Txt>
                <Txt art="klein" farbe="text2">{fehlerText(dokument.error)}</Txt>
              </View>
            </View>
            <Knopf symbol={RotateCw} onPress={() => ablegen(ablage)}>Beleg erneut ablegen</Knopf>
          </>
        ) : (
          <Laeuft text="Der Beleg wird abgelegt …" />
        )}
      </Formularseite>
    );

  const werte = lesen.data ?? (selbst ? LEER : undefined);
  if (bild && werte) return <Pruefen key={bild.uri} bild={bild} werte={werte} fahrzeugId={fahrzeugId} gespeichert={ablegen} />;

  const liest = bereitet || lesen.isPending;
  const quellen = (
    <>
      {Platform.OS !== "web" && <Knopf symbol={Camera} onPress={() => waehlen(ausKamera)} style={s.gross}>Beleg fotografieren</Knopf>}
      <Knopf art={Platform.OS === "web" ? "haupt" : "neben"} symbol={Images} onPress={() => waehlen(() => ausGalerie(1))} style={s.gross}>Aus der Galerie</Knopf>
    </>
  );
  return (
    <Formularseite titel="Beleg scannen" knopf="Schließen" formular={{ senden: async () => schliessen(), laedt: false, meldung: null }}>
      {liest ? (
        <>
          <Laeuft text="Der Beleg wird gelesen. Das dauert ein paar Sekunden." />
          <Knopf art="neben" disabled={bereitet} onPress={abbrechen}>Abbrechen</Knopf>
        </>
      ) : bild && lesen.isError ? (
        <>
          <Txt farbe="faellig" accessibilityLiveRegion="assertive">{fehlerText(lesen.error)}</Txt>
          <Knopf symbol={RotateCw} onPress={() => lesen.mutate(bild.datei)} style={s.gross}>Noch einmal versuchen</Knopf>
          {quellen}
          <Knopf art="still" onPress={() => setSelbst(true)}>Selbst eintragen</Knopf>
        </>
      ) : (
        <>
          <Txt farbe="text2">Leg den Beleg flach hin und fotografiere ihn ganz, bei gutem Licht.</Txt>
          {problem && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive">{problem}</Txt>}
          {quellen}
        </>
      )}
    </Formularseite>
  );
}

function Laeuft({ text }: { text: string }) {
  const f = useFarben();
  return (
    <View style={s.zeile} accessibilityLiveRegion="polite">
      <ActivityIndicator color={f.text} />
      <Txt style={s.fuellt}>{text}</Txt>
    </View>
  );
}

function Pruefen({ bild, werte, fahrzeugId, gespeichert }: { bild: Bild; werte: Beleg; fahrzeugId?: string; gespeichert: (w: Ablage) => void }) {
  const f = useFarben();
  const [art, setArt] = useState<"tankung" | "kosten">(werte.art === "tankung" ? "tankung" : "kosten");
  const datum = useState(werte.datum);
  const euro = useState(werte.betragCent == null ? null : werte.betragCent / 100);
  const auto = useState<string | null>(fahrzeugId ?? null);
  const nichts = Object.values(werte).every((w) => w === null);

  const modus = (eigene: typeof art) => ({
    werte, datum, euro, auto,
    versteckt: art !== eigene,
    gespeichert: (id: string, titel: string) => gespeichert({ fahrzeugId: id, titel: titel.slice(0, 120), datei: bild.datei }),
    oben: (speichert: boolean) => (
      <>
        <Belegbild uri={bild.uri} />
        <View style={[s.pruefen, { backgroundColor: f.flaeche2 }]}>
          <CircleAlert size={20} color={f.bald} />
          <View style={s.fuellt}>
            <Txt art="stark">Bitte prüfen</Txt>
            <Txt art="klein">{nichts ? "Auf dem Bild war nichts sicher lesbar. Trag die Werte selbst ein." : "Vergleiche die Werte mit dem Beleg."}</Txt>
          </View>
        </View>
        {!speichert && <Segment label="Speichern als" optionen={{ tankung: "Tankung", kosten: "Kosten" }} wert={art} onWert={setArt} />}
      </>
    ),
  });

  // Beide bleiben bestehen, damit Eingaben beim Wechsel nicht verschwinden.
  return (
    <>
      <TankungFelder beleg={modus("tankung")} />
      <KostenFelder beleg={modus("kosten")} />
    </>
  );
}

const s = StyleSheet.create({
  gross: { minHeight: 52 },
  zeile: { flexDirection: "row", alignItems: "center", gap: 12 },
  fuellt: { flex: 1 },
  pruefen: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 16 },
});
