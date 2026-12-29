import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CircleGauge, Cog, Droplets, FileText, Fuel, Gauge, type LucideIcon } from "lucide-react-native";
import { barText, datumText, druckAmpel, heuteIso, kmText, pruefpunkte, zahlText, type Fahrzeug, type Pruefpunkt } from "@oldtimer/shared";
import { useFahrzeug, useFahrzeugAendern } from "@oldtimer/shared/hooks";
import { useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Bildschirm, Kopf, Spalten } from "@/components/bildschirm";
import { StiftKnopf } from "@/components/eintraege/gemeinsam";
import { AmpelAnzeige, Balkenanzeige } from "@/components/ui/anzeige";
import { Blatt } from "@/components/ui/blatt";
import { Zahlfeld } from "@/components/ui/feld";
import { Abschnittstitel, Datenliste, Karte, Kreis, useGross } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { Fehlerzustand, Skeleton } from "@/components/ui/zustand";

export default function Technik() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useFahrzeug(id);
  return (
    <Bildschirm kopf={<Kopf titel={q.data ? q.data.marke : "Technik"} zurueck />} neuLaden={q.refetch}>
      {q.data ? <Inhalt fahrzeug={q.data} /> : q.isError ? <Fehlerzustand fehler={q.error} erneut={q.refetch} /> : <><Skeleton style={s.gross} /><Skeleton style={s.gross} /></>}
    </Bildschirm>
  );
}

const datum = (iso: string | null) => iso && datumText(iso);
const km = (n: number | null) => (n == null ? null : kmText(n));

function Inhalt({ fahrzeug: f }: { fahrzeug: Fahrzeug }) {
  const router = useRouter();
  const [blatt, setBlatt] = useState<"druck" | "oel" | null>(null);
  const gross = useGross();
  const punkte = Object.fromEntries(pruefpunkte(f).map((p) => [p.schluessel, p])) as Record<Pruefpunkt["schluessel"], Pruefpunkt>;
  const aendern = (bereich: string) => router.push({ pathname: "/formular/technik", params: { fahrzeugId: f.id, bereich } });
  const jahr = +heuteIso().slice(0, 4);
  const motorAlter = f.motorBaujahr == null ? null : jahr - f.motorBaujahr;
  const intervall = [f.oelIntervallKm != null && kmText(f.oelIntervallKm), f.oelIntervallMonate != null && `${f.oelIntervallMonate} Monate`].filter(Boolean).join(" oder ");

  return (
    <>
      <Spalten
        links={
          <>
            <Abschnitt symbol={Gauge} titel="Reifendruck" aktion={<StiftKnopf label="Reifen ändern" onPress={() => aendern("reifen")} />}>
              <View style={[s.achsen, gross && s.stapel]}>
                <Achse titel="Vorne" ist={f.druckIstVorne} soll={f.druckSollVorne} />
                <Achse titel="Hinten" ist={f.druckIstHinten} soll={f.druckSollHinten} />
              </View>
              <Karte>
                <Datenliste zeilen={[
                  ["Gemessen am", datum(f.druckGemessenAm)],
                  ["Reifengröße", f.reifenGroesse],
                  ["Baujahr vorne", f.reifenBaujahrVorne],
                  ["Baujahr hinten", f.reifenBaujahrHinten],
                ]} />
                <Befund punkt={punkte.reifenalter} />
              </Karte>
              <Knopf symbol={Gauge} onPress={() => setBlatt("druck")}>Druck gemessen</Knopf>
            </Abschnitt>

            <Abschnitt symbol={Fuel} titel="Tank" aktion={<StiftKnopf label="Tank ändern" onPress={() => aendern("tank")} />}>
              <Karte style={s.tank}>
                <Balkenanzeige prozent={f.tankstandPct} titel="Tank" />
                <View style={s.fuellt}>
                  <Datenliste zeilen={[
                    ["Volumen", f.tankvolumenL == null ? null : `${zahlText(f.tankvolumenL)} l`],
                    ["Im Tank", f.tankvolumenL == null || f.tankstandPct == null ? null : `${zahlText((f.tankvolumenL * f.tankstandPct) / 100)} l`],
                  ]} />
                </View>
              </Karte>
            </Abschnitt>
          </>
        }
        rechts={
          <>
            <Abschnitt symbol={Cog} titel="Motor" aktion={<StiftKnopf label="Motor ändern" onPress={() => aendern("motor")} />}>
              <Karte>
                <Datenliste zeilen={[
                  ["Motorcode", f.motorcode],
                  ["Alter", motorAlter == null ? null : `${motorAlter} ${motorAlter === 1 ? "Jahr" : "Jahre"} (${f.motorBaujahr})`],
                  ["Laufleistung", km(f.motorKm)],
                  ["Überholt am", datum(f.motorUeberholtAm)],
                ]} />
              </Karte>
              <Karte>
                <Datenliste zeilen={[
                  ["Ölsorte", f.oelSorte],
                  ["Ölwechsel am", datum(f.oelwechselAm)],
                  ["Bei", km(f.oelwechselKm)],
                  ["Intervall", intervall],
                ]} />
                <Befund punkt={punkte.oel} />
              </Karte>
              <Knopf symbol={Droplets} onPress={() => setBlatt("oel")}>Ölwechsel erledigt</Knopf>
            </Abschnitt>

            <Abschnitt symbol={FileText} titel="Hauptuntersuchung" aktion={<StiftKnopf label="Hauptuntersuchung ändern" onPress={() => aendern("hu")} />}>
              <Karte>
                <Datenliste zeilen={[["Fällig am", datum(f.huFaelligAm)]]} />
                <Befund punkt={punkte.hu} />
              </Karte>
            </Abschnitt>
          </>
        }
      />

      <Blatt offen={blatt === "druck"} onSchliessen={() => setBlatt(null)} titel="Druck gemessen" eingabe>
        <Messung fahrzeug={f} schliessen={() => setBlatt(null)} />
      </Blatt>
      <Blatt offen={blatt === "oel"} onSchliessen={() => setBlatt(null)} titel="Ölwechsel erledigt?">
        <Oelwechsel fahrzeug={f} schliessen={() => setBlatt(null)} />
      </Blatt>
    </>
  );
}

function Abschnitt({ symbol, titel, aktion, children }: { symbol: LucideIcon; titel: string; aktion: ReactNode; children: ReactNode }) {
  return (
    <View style={s.abschnitt}>
      <View>
        <Abschnittstitel symbol={symbol} aktion={aktion}>{titel}</Abschnittstitel>
      </View>
      {children}
    </View>
  );
}

/** Wie im Screenshot: je Achse eine Karte, Istwert groß. */
function Achse({ titel, ist, soll }: { titel: string; ist: number | null; soll: number | null }) {
  const gross = useGross();
  return (
    <Karte style={[s.achse, !gross && s.fuellt]}>
      <Kreis symbol={CircleGauge} />
      <View>
        <Txt art="klein" farbe="text2">{titel}</Txt>
        <Txt art="titel">{ist == null ? "–" : barText(ist)}</Txt>
        <Txt art="klein" farbe="text2">{soll == null ? "Kein Sollwert" : `Soll ${barText(soll)}`}</Txt>
      </View>
      <AmpelAnzeige ampel={druckAmpel(soll, ist)} />
    </Karte>
  );
}

function Befund({ punkt }: { punkt: Pruefpunkt }) {
  return (
    <View style={s.befund}>
      <AmpelAnzeige ampel={punkt.ampel} />
      <Txt art="klein" farbe="text2" style={s.hinweis}>{`${punkt.titel}: ${punkt.hinweis}`}</Txt>
    </View>
  );
}

function Messung({ fahrzeug: f, schliessen }: { fahrzeug: Fahrzeug; schliessen: () => void }) {
  const [vorne, setVorne] = useState(f.druckIstVorne), [hinten, setHinten] = useState(f.druckIstHinten);
  const aendern = useFahrzeugAendern();
  const form = useFormular(async () => {
    await aendern.mutateAsync({ id: f.id, druckIstVorne: vorne, druckIstHinten: hinten, druckGemessenAm: heuteIso() });
    hinweis("Gespeichert");
    schliessen();
  });
  return (
    <View style={s.blatt}>
      <Zahlfeld label="Vorne" einheit="bar" wert={vorne} onWert={setVorne} fehler={form.felder.druckIstVorne} />
      <Zahlfeld label="Hinten" einheit="bar" wert={hinten} onWert={setHinten} fehler={form.felder.druckIstHinten} />
      {form.meldung && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive">{form.meldung}</Txt>}
      <Knopf laedt={form.laedt} onPress={form.senden}>Messung speichern</Knopf>
    </View>
  );
}

function Oelwechsel({ fahrzeug: f, schliessen }: { fahrzeug: Fahrzeug; schliessen: () => void }) {
  const aendern = useFahrzeugAendern();
  const form = useFormular(async () => {
    await aendern.mutateAsync({ id: f.id, oelwechselAm: heuteIso(), oelwechselKm: f.kmStand });
    hinweis("Ölwechsel eingetragen");
    schliessen();
  });
  return (
    <View style={s.blatt}>
      <Txt farbe="text2">{`Als Ölwechsel wird heute, ${datumText(heuteIso())}, bei ${kmText(f.kmStand)} eingetragen. Der vorige Eintrag wird ersetzt.`}</Txt>
      {form.meldung && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive">{form.meldung}</Txt>}
      <Knopf laedt={form.laedt} onPress={form.senden}>Ölwechsel eintragen</Knopf>
      <Knopf art="neben" onPress={schliessen}>Abbrechen</Knopf>
    </View>
  );
}

const s = StyleSheet.create({
  gross: { height: 220 },
  abschnitt: { gap: 12, marginBottom: 8 },
  achsen: { flexDirection: "row", gap: 12 },
  stapel: { flexDirection: "column" },
  achse: { gap: 16, padding: 16 },
  tank: { flexDirection: "row", alignItems: "center", gap: 20 },
  fuellt: { flex: 1 },
  befund: { gap: 4, marginTop: 12 },
  hinweis: { flexShrink: 1 },
  blatt: { gap: 12, paddingBottom: 4 },
});
