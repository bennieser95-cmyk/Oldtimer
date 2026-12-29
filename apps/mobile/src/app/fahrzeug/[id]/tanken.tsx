import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Fuel, Plus, ScanText } from "lucide-react-native";
import { datumText, durchschnittsverbrauch, euroText, kmText, verbrauchJeTankung, zahlText } from "@oldtimer/shared";
import { useTankungen } from "@oldtimer/shared/hooks";
import { Bildschirm, Kopf, Spalten } from "@/components/bildschirm";
import { Zeile } from "@/components/eintraege/gemeinsam";
import { Karte, Kreis } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { useNeu } from "@/lib/grenze";
import { Fehlerzustand, Leerzustand, Skeleton } from "@/components/ui/zustand";

export default function Tanken() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter(), q = useTankungen(id);
  const grenze = useNeu();
  const neu = () => grenze.eintrag(id, () => router.push({ pathname: "/formular/tankung", params: { fahrzeugId: id } }));
  const liste = [...(q.data ?? [])].sort((a, b) => b.datum.localeCompare(a.datum) || b.kmStand - a.kmStand);
  const verbrauch = verbrauchJeTankung(q.data ?? []), schnitt = durchschnittsverbrauch(q.data ?? []);

  return (
    <Bildschirm kopf={<Kopf titel="Tanken" zurueck aktionen={<Knopf symbol={Plus} nurSymbol onPress={neu}>Tankung eintragen</Knopf>} />} neuLaden={q.refetch}>
      <Spalten
        links={
          <>
            <Knopf art="neben" symbol={ScanText} onPress={() => grenze.eintrag(id, () => router.push({ pathname: "/formular/beleg", params: { fahrzeugId: id } }))}>Beleg scannen</Knopf>
            {q.isPending ? (
              <Skeleton style={s.schnitt} />
            ) : !!liste.length && (
                <Karte style={s.kopf} accessible accessibilityLabel={schnitt == null ? "Durchschnittsverbrauch: noch keine Angabe" : `Durchschnittsverbrauch ${zahlText(schnitt, 1)} Liter auf 100 Kilometer`}>
                  <Kreis symbol={Fuel} gross />
                  <View style={s.fuellt}>
                    <View style={s.wert}>
                      <Txt art="titel">{schnitt == null ? "–" : zahlText(schnitt, 1)}</Txt>
                      <Txt art="klein" farbe="text2">l/100 km</Txt>
                    </View>
                    <Txt art="klein" farbe="text2">{schnitt == null ? "Ab der zweiten Volltankung" : "Durchschnittsverbrauch"}</Txt>
                  </View>
                </Karte>
            )}
          </>
        }
        rechts={q.isPending ? (
          <Skeleton style={s.karte} />
        ) : q.isError && !q.data ? (
          <Fehlerzustand fehler={q.error} erneut={q.refetch} />
        ) : !liste.length ? (
          <Leerzustand symbol={Fuel} titel="Noch nichts getankt" text="Trag deine Tankungen ein, dann rechnet die App den Verbrauch aus." aktion={<Knopf symbol={Plus} onPress={neu}>Tankung eintragen</Knopf>} />
        ) : (
          <Karte style={s.liste}>
            {liste.map((t, i) => {
              const v = verbrauch.get(t.id);
              return (
                <Zeile
                  key={t.id} erste={i === 0} label="Tankung ändern"
                  onPress={() => router.push({ pathname: "/formular/tankung", params: { id: t.id, fahrzeugId: id } })}
                  rechts={
                    <View style={s.rechts}>
                      <Txt art="stark" style={s.zahlen}>{euroText(t.betragCent)}</Txt>
                      {(v != null || !t.vollgetankt) && <Txt art="klein" farbe="text2" style={s.zahlen}>{v != null ? `${zahlText(v, 1)} l/100 km` : "Teilfüllung"}</Txt>}
                    </View>
                  }
                >
                  <Txt art="stark">{datumText(t.datum)}</Txt>
                  <Txt art="klein" farbe="text2">{`${zahlText(t.liter, 1)} l · ${kmText(t.kmStand)}`}</Txt>
                  {t.tankstelle ? <Txt art="klein" farbe="text2" numberOfLines={1}>{t.tankstelle}</Txt> : null}
                </Zeile>
              );
            })}
          </Karte>
        )}
      />
    </Bildschirm>
  );
}

const s = StyleSheet.create({
  schnitt: { height: 96 }, karte: { height: 260 },
  // Passt der Text nicht neben das Symbol, rutscht er darunter.
  kopf: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 16 },
  fuellt: { flexGrow: 1, flexShrink: 1 },
  wert: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  liste: { paddingVertical: 4 },
  rechts: { alignItems: "flex-end", gap: 2 },
  zahlen: { fontVariant: ["tabular-nums"] },
});
