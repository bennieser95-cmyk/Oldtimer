import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import {
  CalendarDays, ChevronRight, CircleGauge, Cog, FileDown, FileText, Folder, Fuel, Gauge, Images, ListChecks, Lock,
  Pencil, Plus, Route, Trash2, Wrench, type LucideIcon,
} from "lucide-react-native";
import {
  TEXTE, anstehend, barText, datumText, druckAmpel, durchschnittsverbrauch, euroText, kmText, offeneAufgaben, pruefpunkte,
  saisonText, ueberfaellig, zahlText, type Fahrzeug,
} from "@oldtimer/shared";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { useAufgaben, useDokumente, useFahrzeugLoeschen, useTankungen, useTermine } from "@oldtimer/shared/hooks";
import { Bildschirm, Kopf, Spalten } from "@/components/bildschirm";
import { MitFahrzeug } from "@/components/fahrzeug/seitenzustand";
import { AmpelAnzeige } from "@/components/ui/anzeige";
import { Chip } from "@/components/ui/auswahl";
import { Bestaetigung } from "@/components/ui/blatt";
import { Fahrzeugbild } from "@/components/ui/fahrzeugbild";
import { Abschnittstitel, Datenliste, Karte, Kreis, useGross } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { Skeleton } from "@/components/ui/zustand";
import { useGrenze, useNeu } from "@/lib/grenze";
import { mappeOeffnen } from "@/lib/mappe";
import { useFarben } from "@/lib/thema";

export default function Fahrzeugseite() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <MitFahrzeug id={id} titel="Fahrzeug">{(f, neuLaden) => <Uebersicht f={f} neuLaden={neuLaden} />}</MitFahrzeug>;
}

/** Überschrift mit Weg zur Einzelseite, darunter die Zusammenfassung. */
function Abschnitt({ titel, symbol, ziel, neu, children }: { titel: string; symbol: LucideIcon; ziel: string; neu?: [string, string]; children: ReactNode }) {
  const router = useRouter(), grenze = useNeu(), { id } = useLocalSearchParams<{ id: string }>();
  return (
    <View style={s.abschnitt}>
      <Abschnittstitel
        symbol={symbol}
        aktion={
          <View style={s.knoepfe}>
            {neu && <Knopf symbol={Plus} nurSymbol onPress={() => grenze.eintrag(id, () => router.push(neu[1] as Href))}>{neu[0]}</Knopf>}
            <Knopf art="neben" symbol={ChevronRight} nurSymbol onPress={() => router.push(ziel as Href)}>{`${titel} öffnen`}</Knopf>
          </View>
        }
      >
        {titel}
      </Abschnittstitel>
      {children}
    </View>
  );
}

/** Lädt noch, fehlgeschlagen, leer oder Inhalt, innerhalb einer Karte. */
function Liste<T>({ q, leer, children }: { q: { data?: T[]; error: unknown; refetch: () => unknown }; leer: string; children: (daten: T[]) => ReactNode }) {
  if (!q.data) {
    if (!q.error) return <Skeleton style={s.laden} />;
    return (
      <Karte style={s.gap}>
        <Txt farbe="faellig">{fehlerText(q.error)}</Txt>
        <Knopf art="neben" onPress={() => { void q.refetch(); }}>Erneut versuchen</Knopf>
      </Karte>
    );
  }
  return <Karte style={s.gap}>{q.data.length ? children(q.data) : <Txt farbe="text2">{leer}</Txt>}</Karte>;
}

function Zeile({ titel, zusatz, children }: { titel: string; zusatz?: string; children?: ReactNode }) {
  const gross = useGross();
  return (
    <View style={[s.zeile, gross && s.stapel]}>
      <View style={!gross && s.fuellt}>
        <Txt art="stark" numberOfLines={gross ? undefined : 2}>{titel}</Txt>
        {!!zusatz && <Txt art="klein" farbe="text2">{zusatz}</Txt>}
      </View>
      {children}
    </View>
  );
}

function Uebersicht({ f, neuLaden }: { f: Fahrzeug; neuLaden: () => Promise<unknown> }) {
  const router = useRouter(), farben = useFarben(), grenze = useNeu(), gesperrt = useGrenze().gesperrt.has(f.id);
  const tankungen = useTankungen(f.id), aufgaben = useAufgaben(f.id), dokumente = useDokumente(f.id), termine = useTermine(f.id);
  const loeschen = useFahrzeugLoeschen();
  const grosseSchrift = useGross();
  const [rueckfrage, setRueckfrage] = useState(false), [mappe, setMappe] = useState(false);
  const seite = `/fahrzeug/${f.id}`;
  const form = (name: string) => `/formular/${name}?fahrzeugId=${f.id}`;
  const gehe = (ziel: string) => () => router.push(ziel as Href);
  const saison = saisonText(f.saisonVon, f.saisonBis);
  const verbrauch = durchschnittsverbrauch(tankungen.data ?? []);

  async function mappeErstellen() {
    setMappe(true);
    try {
      await mappeOeffnen(f); // meldet Fehler selbst
    } finally {
      setMappe(false);
    }
  }

  return (
    <Bildschirm
      neuLaden={() => Promise.all([neuLaden(), tankungen.refetch(), aufgaben.refetch(), dokumente.refetch(), termine.refetch()])}
      kopf={
        <Kopf
          titel={`${f.marke} ${f.modell}`} zurueck
          aktionen={
            <>
              <Knopf art="neben" symbol={Pencil} nurSymbol onPress={gehe(`/formular/fahrzeug?id=${f.id}`)}>Fahrzeug bearbeiten</Knopf>
              <Knopf art="neben" symbol={Trash2} nurSymbol onPress={() => setRueckfrage(true)}>Fahrzeug löschen</Knopf>
            </>
          }
        />
      }
    >
      <Spalten
        links={
          <>
            <Pressable accessibilityRole="imagebutton" accessibilityLabel="Bilder öffnen" onPress={gehe(`${seite}/bilder`)}>
              <Fahrzeugbild fahrzeug={f} style={s.foto} />
            </Pressable>

            <View style={s.gap}>
              <View>
                <Txt art="titel" ueberschrift>{f.marke} {f.modell}</Txt>
                {saison && <Txt art="klein" farbe="text2">Saison: {saison}</Txt>}
              </View>
              <View style={s.chips}>
                {/* Gleich hoch wie der antippbare Chip daneben. */}
                <View style={s.chip}><Chip symbol={Route}>{kmText(f.kmStand)}</Chip></View>
                {!!f.kennzeichen && <View style={s.chip}><Chip>{f.kennzeichen}</Chip></View>}
                <Chip symbol={Images} onPress={gehe(`${seite}/bilder`)}>{f.bilder.length === 0 ? "Bilder hinzufügen" : f.bilder.length === 1 ? "1 Bild" : `${f.bilder.length} Bilder`}</Chip>
              </View>
            </View>

            {gesperrt && (
              <Karte style={s.gap}>
                <View style={s.zeile}>
                  <Kreis symbol={Lock} />
                  <Txt art="klein" style={s.fuellt}>Bei diesem Fahrzeug ist Neues gesperrt. Ansehen, ändern, löschen und exportieren geht weiter.</Txt>
                </View>
                <Knopf art="neben" onPress={() => router.push({ pathname: "/stufen", params: { grund: "eintrag" } })}>Stufen ansehen</Knopf>
              </Karte>
            )}

            <Knopf symbol={Fuel} onPress={() => grenze.eintrag(f.id, gehe(form("tankung")))} style={s.gross}>Tanken eintragen</Knopf>

            <Abschnitt titel="Zustand" symbol={Wrench} ziel={`${seite}/technik`}>
              <Karte style={s.gap}>
                {pruefpunkte(f).map((p) => (
                  <Zeile key={p.schluessel} titel={p.titel} zusatz={p.hinweis}><AmpelAnzeige ampel={p.ampel} /></Zeile>
                ))}
              </Karte>
            </Abschnitt>

            <Abschnitt titel="Tanken" symbol={Fuel} ziel={`${seite}/tanken`} neu={["Tankung hinzufügen", form("tankung")]}>
              <Liste q={tankungen} leer="Noch keine Tankung eingetragen.">
                {(liste) => {
                  const letzte = [...liste].sort((a, b) => b.datum.localeCompare(a.datum) || b.kmStand - a.kmStand)[0]!;
                  return (
                    <>
                      <Zeile titel="Verbrauch im Schnitt" zusatz={verbrauch == null ? "Ab der zweiten Volltankung" : undefined}>
                        <Txt art="zahl">{verbrauch == null ? "–" : `${zahlText(verbrauch, 1)} l`}</Txt>
                      </Zeile>
                      <Zeile titel="Letzte Tankung" zusatz={`${datumText(letzte.datum)}, ${zahlText(letzte.liter, 1)} l`}>
                        <Txt art="zahl">{euroText(letzte.betragCent)}</Txt>
                      </Zeile>
                    </>
                  );
                }}
              </Liste>
            </Abschnitt>
          </>
        }
        rechts={
          <>
            <Abschnitt titel="Reifendruck" symbol={Gauge} ziel={`${seite}/technik`}>
              <View style={[s.achsen, grosseSchrift && s.stapelAchsen]}>
                {([["Vorne", f.druckSollVorne, f.druckIstVorne], ["Hinten", f.druckSollHinten, f.druckIstHinten]] as const).map(([achse, soll, ist]) => (
                  <Pressable key={achse} accessibilityRole="button" onPress={gehe(`${form("technik")}&bereich=reifen`)} style={!grosseSchrift && s.fuellt}>
                    <Karte style={s.achse}>
                      <Kreis symbol={CircleGauge} />
                      <View>
                        <Txt art="klein" farbe="text2">{achse}</Txt>
                        <Txt art="titel">{ist == null ? "–" : barText(ist)}</Txt>
                        <Txt art="klein" farbe="text2">Soll {soll == null ? "–" : barText(soll)}</Txt>
                      </View>
                      <AmpelAnzeige ampel={druckAmpel(soll, ist)} />
                    </Karte>
                  </Pressable>
                ))}
              </View>
            </Abschnitt>

            <Abschnitt titel="Motor" symbol={Cog} ziel={`${seite}/technik`}>
              <Karte>
                <Datenliste zeilen={[
                  ["Motorcode", f.motorcode],
                  ["Laufleistung", f.motorKm == null ? null : kmText(f.motorKm)],
                  ["Ölwechsel", f.oelwechselAm == null ? null : datumText(f.oelwechselAm)],
                  ["Ölsorte", f.oelSorte],
                ]} />
              </Karte>
            </Abschnitt>

            <Abschnitt titel="Aufgaben" symbol={ListChecks} ziel={`${seite}/aufgaben`} neu={["Aufgabe hinzufügen", form("aufgabe")]}>
              <Liste q={aufgaben} leer="Noch keine Aufgabe eingetragen.">
                {(liste) => {
                  const offen = offeneAufgaben(liste);
                  if (!offen.length) return <Txt farbe="text2">Alles erledigt.</Txt>;
                  return (
                    <>
                      {offen.slice(0, 3).map((a) => (
                        <Zeile key={a.id} titel={a.titel} zusatz={[TEXTE.bereich[a.bereich], a.faelligAm && `bis ${datumText(a.faelligAm)}`].filter(Boolean).join(", ")} />
                      ))}
                      {offen.length > 3 && <Txt art="klein" farbe="text2">und {offen.length - 3} weitere</Txt>}
                    </>
                  );
                }}
              </Liste>
            </Abschnitt>

            <Abschnitt titel="Termine" symbol={CalendarDays} ziel={`${seite}/termine`} neu={["Termin hinzufügen", form("termin")]}>
              <Liste q={termine} leer="Noch kein Termin eingetragen.">
                {(liste) => {
                  const offen = [...ueberfaellig(liste), ...anstehend(liste)];
                  if (!offen.length) return <Txt farbe="text2">Nichts geplant.</Txt>;
                  return offen.slice(0, 3).map((t) => (
                    <Zeile key={t.id} titel={t.titel} zusatz={datumText(t.datum)}>
                      {ueberfaellig([t]).length > 0 && <AmpelAnzeige ampel="faellig" />}
                    </Zeile>
                  ));
                }}
              </Liste>
            </Abschnitt>

            <Abschnitt titel="Datenblatt" symbol={FileText} ziel={`${seite}/datenblatt`}>
              <Karte>
                <Datenliste zeilen={[["Baujahr", f.baujahr], ["Farbe", f.farbe], ["Kraftstoff", TEXTE.kraftstoff[f.kraftstoff]]]} />
              </Karte>
            </Abschnitt>

            <Abschnitt titel="Dokumente" symbol={Folder} ziel={`${seite}/dokumente`} neu={["Dokument hinzufügen", form("dokument")]}>
              <Liste q={dokumente} leer="Noch kein Dokument abgelegt.">
                {(liste) => (
                  <>
                    {liste.slice(0, 3).map((d) => <Zeile key={d.id} titel={d.titel} zusatz={TEXTE.dokument[d.art]} />)}
                    {liste.length > 3 && <Txt art="klein" farbe="text2">und {liste.length - 3} weitere</Txt>}
                  </>
                )}
              </Liste>
            </Abschnitt>

            <Knopf art="neben" symbol={FileDown} laedt={mappe} onPress={mappeErstellen} style={[s.gross, { borderWidth: 1, borderColor: farben.linie }]}>Fahrzeugmappe (PDF)</Knopf>
          </>
        }
      />

      <Bestaetigung
        offen={rueckfrage} onSchliessen={() => setRueckfrage(false)}
        titel={`${f.marke} ${f.modell} löschen?`}
        text="Bilder, Aufgaben, Tankungen, Termine, Kosten und Dokumente werden mit gelöscht. Das lässt sich nicht rückgängig machen."
        knopf="Fahrzeug löschen"
        aktion={async () => {
          await loeschen.mutateAsync(f.id);
          hinweis("Fahrzeug gelöscht");
          router.dismissTo("/garage");
        }}
      />
    </Bildschirm>
  );
}

const s = StyleSheet.create({
  foto: { aspectRatio: 16 / 11 },
  gap: { gap: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 44, justifyContent: "center" },
  gross: { minHeight: 52 },
  abschnitt: { marginTop: 8 },
  knoepfe: { flexDirection: "row", gap: 8 },
  zeile: { flexDirection: "row", alignItems: "center", gap: 12 },
  fuellt: { flex: 1 },
  stapel: { flexDirection: "column", alignItems: "stretch", gap: 4 },
  achsen: { flexDirection: "row", gap: 16 },
  stapelAchsen: { flexDirection: "column" },
  achse: { gap: 12, padding: 16 },
  laden: { height: 96 },
});
