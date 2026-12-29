import { useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { FlaskConical, Info, Lock } from "lucide-react-native";
import { FREIE_FAHRZEUGE, PREISE, TEST_TAGE, datumText, euroText, heuteIso, type Stufe, type Stufenaktion } from "@oldtimer/shared";
import { useStufe, useStufeAendern } from "@oldtimer/shared/hooks";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Bildschirm, Kopf } from "@/components/bildschirm";
import { STUFENNAME, stufenEnde } from "@/components/eintraege/stufe";
import { Chip } from "@/components/ui/auswahl";
import { Bestaetigung } from "@/components/ui/blatt";
import { Karte, Kreis } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { Fehlerzustand, Skeleton } from "@/components/ui/zustand";
import { useGrenze } from "@/lib/grenze";

const FREI = `${FREIE_FAHRZEUGE} Fahrzeug${FREIE_FAHRZEUGE === 1 ? "" : "e"}`;
const GRUND = {
  fahrzeug: { titel: "Mehr Fahrzeuge brauchen eine Stufe", text: `Kostenlos ist in deiner Garage Platz für ${FREI}.` },
  eintrag: { titel: "Hier ist Neues gesperrt", text: `Kostenlos gehen neue Einträge, Fotos und Dokumente nur für ${FREI}, das zuerst angelegte.` },
};

type Kauf = { aktion: Exclude<Stufenaktion, "zuruecksetzen">; titel: string; text: string; knopf: string };

export default function Stufen() {
  const { grund } = useLocalSearchParams<{ grund?: keyof typeof GRUND }>();
  const q = useStufe();
  return (
    <Bildschirm kopf={<Kopf titel="Stufen" zurueck />} neuLaden={q.refetch}>
      {q.isPending ? (
        <><Skeleton style={s.laden} /><Skeleton style={s.laden} /><Skeleton style={s.laden} /></>
      ) : q.isError && !q.data ? (
        <Fehlerzustand fehler={q.error} erneut={q.refetch} />
      ) : (
        <Auswahl stufe={q.data} grund={grund} />
      )}
    </Bildschirm>
  );
}

function Auswahl({ stufe, grund }: { stufe: Stufe; grund?: keyof typeof GRUND }) {
  const aendern = useStufeAendern();
  const { gesperrt, voll } = useGrenze();
  const { width, fontScale } = useWindowDimensions();
  // Drei Stufen nebeneinander nur, wenn die Knopftexte auch bei großer Schrift passen.
  const nebeneinander = width / fontScale >= 900;
  const [kauf, setKauf] = useState<Kauf | null>(null), [offen, setOffen] = useState(false);
  // Außerhalb der Funktion unten gelesen: Der React Compiler wertet Zugriffe darin schon beim Zeichnen aus.
  const gewaehlt = kauf?.aktion;
  const { art, simuliert } = stufe;
  const g = grund && (grund === "fahrzeug" ? voll : gesperrt.size > 0) ? GRUND[grund] : null;
  const testbar = art === "kostenlos" && stufe.testMoeglich;

  const fragen = (neu: Kauf) => { setKauf(neu); setOffen(true); };
  const abschluss = simuliert ? " Testbetrieb: Es wird nichts abgebucht." : "";

  return (
    <View style={[s.spalte, !nebeneinander && s.begrenzt]}>
      {g && (
        <Karte style={s.zeile}>
          <Kreis symbol={Lock} />
          <View style={s.fuellt}>
            <Txt art="stark" ueberschrift>{g.titel}</Txt>
            <Txt art="klein">{g.text}</Txt>
            <Txt art="klein" farbe="text2">Ansehen, ändern, löschen und exportieren geht weiter.</Txt>
          </View>
        </Karte>
      )}
      <Karte style={s.zeile}>
        <Kreis symbol={simuliert ? FlaskConical : Info} />
        <Txt art="stark" style={s.fuellt}>{simuliert ? "Testbetrieb: Es wird nichts abgebucht." : "Käufe sind noch nicht möglich."}</Txt>
      </Karte>
      <Txt farbe="text2">Alle Funktionen gibt es in jeder Stufe. Der Unterschied ist die Zahl der Fahrzeuge.</Txt>

      <View style={nebeneinander ? s.reihe : s.spalte}>
        <Plan breit={nebeneinander} name={STUFENNAME.kostenlos} preis={euroText(0)} dauer="dauerhaft" fahrzeuge={FREI} aktuell={art === "kostenlos"} />

        <Plan breit={nebeneinander} name={STUFENNAME.abo} preis={euroText(PREISE.aboCent)} dauer="im Jahr" fahrzeuge="Mehr Fahrzeuge, ohne Grenze"
          aktuell={art === "abo" || art === "test"} zusatz={art === "test" || art === "abo" ? stufenEnde(stufe) : undefined}>
          {simuliert && testbar && (
            <>
              <Knopf onPress={() => fragen({ aktion: "testen", titel: `${TEST_TAGE} Tage testen?`, text: `Der Test endet nach ${TEST_TAGE} Tagen von selbst. Es wird nichts fällig.`, knopf: "Test starten" })}>{`${TEST_TAGE} Tage kostenlos testen`}</Knopf>
              <Txt art="klein" farbe="text2">Der Test endet von selbst. Es wird nichts fällig.</Txt>
            </>
          )}
          {simuliert && (art === "kostenlos" || art === "test") && (
            <Knopf art={testbar ? "neben" : "haupt"} onPress={() => fragen({ aktion: "abo", titel: "Jahresabo wählen?", text: `${euroText(PREISE.aboCent)} im Jahr.${abschluss}`, knopf: "Jahresabo wählen" })}>Jahresabo wählen</Knopf>
          )}
        </Plan>

        <Plan breit={nebeneinander} name={STUFENNAME.einmal} preis={euroText(PREISE.einmalCent)} dauer="einmal" fahrzeuge="Mehr Fahrzeuge, ohne Grenze" aktuell={art === "einmal"}>
          {simuliert && art !== "einmal" && (
            <Knopf art="neben" onPress={() => fragen({ aktion: "einmal", titel: "Einmal kaufen?", text: `Einmalig ${euroText(PREISE.einmalCent)}.${abschluss}`, knopf: "Einmalkauf abschließen" })}>Einmal kaufen</Knopf>
          )}
        </Plan>
      </View>

      {simuliert && (art !== "kostenlos" || !stufe.testMoeglich) && (
        <Knopf art="still" laedt={aendern.isPending && !offen}
          onPress={() => aendern.mutate("zuruecksetzen", { onSuccess: () => hinweis("Zurück auf Kostenlos"), onError: (e) => hinweis(fehlerText(e), "fehler") })}>
          Testbetrieb zurücksetzen
        </Knopf>
      )}

      <Bestaetigung neutral offen={offen} onSchliessen={() => setOffen(false)} titel={kauf?.titel ?? ""} text={kauf?.text ?? ""} knopf={kauf?.knopf}
        aktion={async () => {
          if (!gewaehlt) return;
          const neu = await aendern.mutateAsync(gewaehlt);
          hinweis(neu.art === "test" && neu.bis ? `Test läuft bis ${datumText(heuteIso(new Date(neu.bis)))}` : `Deine Stufe: ${STUFENNAME[neu.art]}`);
        }} />
    </View>
  );
}

function Plan({ breit, name, preis, dauer, fahrzeuge, aktuell, zusatz, children }: { breit: boolean; name: string; preis: string; dauer: string; fahrzeuge: string; aktuell: boolean; zusatz?: string; children?: React.ReactNode }) {
  return (
    <Karte style={[s.plan, breit && s.fuellt]}>
      <View style={s.planKopf}>
        <Txt art="abschnitt" ueberschrift style={s.waechst}>{name}</Txt>
        {aktuell && <Chip>Deine Stufe</Chip>}
      </View>
      <View style={s.preis}>
        <Txt art="titel">{preis}</Txt>
        <Txt art="klein" farbe="text2">{dauer}</Txt>
      </View>
      <Txt>{fahrzeuge}</Txt>
      {zusatz && <Txt art="klein" farbe="text2">{zusatz}</Txt>}
      {children}
    </Karte>
  );
}

const s = StyleSheet.create({
  laden: { height: 160 },
  zeile: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  fuellt: { flex: 1 },
  spalte: { gap: 16 },
  begrenzt: { width: "100%", maxWidth: 560, alignSelf: "center" },
  reihe: { flexDirection: "row", gap: 16 },
  plan: { gap: 10 },
  planKopf: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, minHeight: 36 },
  waechst: { flexGrow: 1 },
  preis: { flexDirection: "row", alignItems: "baseline", gap: 8 },
});
