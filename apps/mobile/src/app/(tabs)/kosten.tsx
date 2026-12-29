import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Fuel, Plus, ScanText, Wallet } from "lucide-react-native";
import { MONATE, TEXTE, datumText, euroText, heuteIso, kostenUebersicht, zahlText, type Kostenart } from "@oldtimer/shared";
import { useFahrzeuge, useKosten, useTankungen } from "@oldtimer/shared/hooks";
import { Bildschirm, Kopf, Spalten, useBreit } from "@/components/bildschirm";
import { Zeile, fahrzeugName } from "@/components/eintraege/gemeinsam";
import { Chip } from "@/components/ui/auswahl";
import { Auswahlfeld } from "@/components/ui/feld";
import { Abschnittstitel, Datenliste, Karte, Kreis, useGross } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { Fehlerzustand, Leerzustand, Skeleton } from "@/components/ui/zustand";
import { useNeu } from "@/lib/grenze";
import { useFarben } from "@/lib/thema";

export default function Kosten() {
  const router = useRouter(), qc = useQueryClient(), breit = useBreit(), gross = useGross();
  const kosten = useKosten(), tankungen = useTankungen(), autos = useFahrzeuge();
  const diesesJahr = +heuteIso().slice(0, 4);
  const [jahr, setJahr] = useState(diesesJahr);
  const [auto, setAuto] = useState<string | null>(null);
  const grenze = useNeu();
  const params: { fahrzeugId?: string } = auto ? { fahrzeugId: auto } : {};
  const neu = () => grenze.eintrag(auto, () => router.push({ pathname: "/formular/kosten", params }));
  const scannen = () => grenze.eintrag(auto, () => router.push({ pathname: "/formular/beleg", params }));
  const fehlt = [kosten, tankungen, autos].find((q) => q.isError && !q.data);

  const meine = <T extends { fahrzeugId: string }>(l: T[]) => (auto ? l.filter((x) => x.fahrzeugId === auto) : l);
  const k = meine(kosten.data ?? []), t = meine(tankungen.data ?? []);
  const jahre = [...new Set([diesesJahr, jahr, ...[...k, ...t].map((x) => +x.datum.slice(0, 4))])].sort((a, b) => b - a);
  const { summe, jeArt, jeMonat } = kostenUebersicht(k, t, jahr);
  const name = (id: string) => { const f = autos.data?.find((x) => x.id === id); return f && !auto ? fahrzeugName(f) : null; };
  const posten = [
    ...k.map((x) => ({ id: x.id, datum: x.datum, cent: x.betragCent, titel: x.beschreibung, art: TEXTE.kosten[x.kategorie], auto: x.fahrzeugId, tankung: false })),
    ...t.map((x) => ({ id: x.id, datum: x.datum, cent: x.betragCent, titel: `Tankung, ${zahlText(x.liter, 1)} l`, art: "Tankprotokoll", auto: x.fahrzeugId, tankung: true })),
  ].filter((x) => +x.datum.slice(0, 4) === jahr).sort((a, b) => b.datum.localeCompare(a.datum));

  return (
    <Bildschirm kopf={<Kopf titel="Kosten" aktionen={<Knopf symbol={Plus} nurSymbol onPress={neu}>Kosten eintragen</Knopf>} />} mitLeiste neuLaden={() => qc.invalidateQueries({ queryKey: ["daten"] })}>
      <Knopf art="neben" symbol={ScanText} onPress={scannen} style={breit && s.schmal}>Beleg scannen</Knopf>
      {fehlt ? (
        <Fehlerzustand fehler={fehlt.error} erneut={() => { void kosten.refetch(); void tankungen.refetch(); void autos.refetch(); }} />
      ) : kosten.isPending || tankungen.isPending || autos.isPending ? (
        <Spalten links={<Skeleton style={s.diagramm} />} rechts={<><Skeleton style={s.filter} /><Skeleton style={s.filter} /></>} />
      ) : (
        <>
          {(autos.data?.length ?? 0) > 1 && (
            <Auswahlfeld style={breit && s.feld} label="Fahrzeug" leer="Alle Fahrzeuge" wert={auto} onWert={setAuto} optionen={Object.fromEntries(autos.data!.map((f) => [f.id, fahrzeugName(f)]))} />
          )}
          {jahre.length > 1 && (
            <View style={s.jahre} accessibilityLabel="Jahr">
              {jahre.map((j) => <Chip key={j} aktiv={j === jahr} onPress={() => setJahr(j)}>{String(j)}</Chip>)}
            </View>
          )}
          {!posten.length ? (
            <Leerzustand symbol={Wallet} titel={`Keine Kosten in ${jahr}`} text="Trag Rechnungen ein. Tankungen zählen von selbst mit." aktion={<Knopf symbol={Plus} onPress={neu}>Kosten eintragen</Knopf>} />
          ) : (
            <Spalten
              links={<>
                <Karte>
                  <Txt art="anzeige" adjustsFontSizeToFit numberOfLines={1}>{euroText(summe)}</Txt>
                  <Txt art="klein" farbe="text2">{`Ausgaben ${jahr}, Monatswerte in Euro`}</Txt>
                  <Monatsbalken werte={jeMonat} />
                </Karte>
                <View>
                  <Abschnittstitel>Nach Art</Abschnittstitel>
                  <Karte style={s.liste}>
                    <Datenliste zeilen={(Object.entries(jeArt) as [Kostenart, number][]).sort((a, b) => b[1] - a[1]).map(([art, cent]) => [TEXTE.kosten[art], euroText(cent)])} />
                  </Karte>
                </View>
              </>}
              rechts={
                <View>
                  <Abschnittstitel>Einzelposten</Abschnittstitel>
                  <Karte style={s.liste}>
                    {posten.map((p, i) => (
                      <Zeile
                        key={p.id} erste={i === 0} label={p.tankung ? "Tankprotokoll öffnen" : "Kosten ändern"}
                        links={<Kreis symbol={p.tankung ? Fuel : Wallet} />}
                        rechts={<Txt art="stark" style={s.zahlen}>{euroText(p.cent)}</Txt>}
                        onPress={() => p.tankung
                          ? router.push({ pathname: "/fahrzeug/[id]/tanken", params: { id: p.auto } })
                          : router.push({ pathname: "/formular/kosten", params: { id: p.id, fahrzeugId: p.auto } })}
                      >
                        <Txt art="stark" numberOfLines={gross ? undefined : 2}>{p.titel}</Txt>
                        <Txt art="klein" farbe="text2">{`${datumText(p.datum)} · ${p.art}`}</Txt>
                        {name(p.auto) && <Txt art="klein" farbe="text2" numberOfLines={gross ? undefined : 2}>{name(p.auto)}</Txt>}
                      </Zeile>
                    ))}
                  </Karte>
                </View>
              }
            />
          )}
        </>
      )}
    </Bildschirm>
  );
}

const HOEHE = 96;
const BETRAG = 52; // Platz für den gedrehten Betrag über dem Balken

/** Zwölf senkrechte Balken, der Betrag steht hochkant darüber: nebeneinander passt er auf kein Handy. */
function Monatsbalken({ werte }: { werte: number[] }) {
  const f = useFarben();
  const max = Math.max(...werte, 1);
  return (
    <View style={s.balken}>
      {werte.map((cent, i) => (
        <View key={MONATE[i]} style={s.spalte} accessible accessibilityLabel={`${MONATE[i]}: ${euroText(cent)}`}>
          <View style={s.betrag}>
            {cent > 0 && <Txt art="mini" numberOfLines={1} maxFontSizeMultiplier={1} style={s.gedreht}>{zahlText(cent / 100)}</Txt>}
          </View>
          <View style={[s.saeule, { height: cent > 0 ? Math.max(6, (cent / max) * HOEHE) : 2, backgroundColor: cent > 0 ? f.akzentKraeftig : f.linie }]} />
          <Txt art="mini" farbe="text2" maxFontSizeMultiplier={1}>{MONATE[i]![0]}</Txt>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  filter: { height: 52 }, diagramm: { height: 260 },
  schmal: { alignSelf: "flex-start" },
  feld: { maxWidth: 480 },
  jahre: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  liste: { paddingVertical: 4 },
  zahlen: { fontVariant: ["tabular-nums"] },
  balken: { flexDirection: "row", alignItems: "flex-end", gap: 4, marginTop: 16 },
  spalte: { flex: 1, alignItems: "center", gap: 6 },
  betrag: { height: BETRAG, alignSelf: "stretch", alignItems: "center", justifyContent: "flex-end" },
  gedreht: { position: "absolute", bottom: BETRAG / 2 - 8, width: BETRAG, maxWidth: BETRAG, textAlign: "left", transform: [{ rotate: "-90deg" }], fontVariant: ["tabular-nums"] },
  saeule: { alignSelf: "stretch", borderRadius: 999 },
});
