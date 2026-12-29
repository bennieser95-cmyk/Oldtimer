import { useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { CarFront, Plus, Search, SearchX } from "lucide-react-native";
import { RADIUS, fahrzeugAmpel, kmText } from "@oldtimer/shared";
import { useFahrzeuge } from "@oldtimer/shared/hooks";
import { Kopf, Seite, useBreit, useListenrand } from "@/components/bildschirm";
import { passt, sortiert, type Sortierung } from "@oldtimer/shared";
import { AmpelAnzeige } from "@/components/ui/anzeige";
import { Segment } from "@/components/ui/auswahl";
import { Fahrzeugbild } from "@/components/ui/fahrzeugbild";
import { Textfeld } from "@/components/ui/feld";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { useGross } from "@/components/ui/karte";
import { Fehlerzustand, Leerzustand, Skeleton } from "@/components/ui/zustand";
import { useNeu } from "@/lib/grenze";
import { INHALT_MAX } from "@/lib/masse";
import { useFarben } from "@/lib/thema";

export default function Garage() {
  const router = useRouter(), f = useFarben();
  const rand = useListenrand(true);
  const breit = useBreit(), { width } = useWindowDimensions(), gross = useGross();
  const spalten = !breit ? 1 : width >= 1000 ? 3 : 2;
  // Feste Breite, damit eine einzelne letzte Karte nicht über die ganze Zeile wächst.
  const karte = spalten > 1 ? { width: (Math.min(width, INHALT_MAX) - 2 * rand.paddingHorizontal - 16 * (spalten - 1)) / spalten } : undefined;
  const q = useFahrzeuge();
  const [suche, setSuche] = useState(""), [nach, setNach] = useState<Sortierung>("marke");
  const [zieht, setZieht] = useState(false);
  const alle = q.data ?? [];
  const treffer = sortiert(alle.filter((x) => passt(x, suche)), nach);
  const neu = useNeu();
  const anlegen = () => neu.fahrzeug(() => router.push("/formular/fahrzeug"));

  return (
    <Seite kopf={<Kopf titel="Garage" aktionen={<Knopf symbol={Plus} nurSymbol onPress={anlegen}>Fahrzeug anlegen</Knopf>} />}>
      <FlatList
        // numColumns darf sich nicht ändern, deshalb der key. Suche und Sortierung liegen außerhalb und bleiben.
        key={spalten} numColumns={spalten} columnWrapperStyle={spalten > 1 ? s.reihe : undefined}
        contentContainerStyle={rand} data={treffer} keyExtractor={(x) => x.id}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets
        refreshControl={<RefreshControl refreshing={zieht} tintColor={f.text2} onRefresh={() => { setZieht(true); void q.refetch().finally(() => setZieht(false)); }} />}
        ListHeaderComponent={
          alle.length > 0 ? (
            <View style={breit ? s.filterBreit : s.oben}>
              <Textfeld label="Suche" wert={suche} onWert={setSuche} symbol={Search} placeholder="Marke, Modell, Kennzeichen" autoCorrect={false} returnKeyType="search" style={breit && s.fuellt} />
              <Segment label="Sortieren" optionen={{ marke: "Marke", kennzeichen: "Kennzeichen" }} wert={nach} onWert={setNach} style={breit && s.sortieren} />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          q.isPending ? (
            <View style={spalten > 1 ? s.raster : s.oben}>
              {Array.from({ length: Math.max(spalten, 2) }, (_, i) => <Skeleton key={i} style={[s.foto, karte]} />)}
            </View>
          ) : q.isError && !q.data ? (
            <Fehlerzustand fehler={q.error} erneut={q.refetch} />
          ) : alle.length ? (
            <Leerzustand symbol={SearchX} titel="Nichts gefunden" text={`Kein Fahrzeug passt zu „${suche.trim()}“.`} aktion={<Knopf onPress={() => setSuche("")}>Suche leeren</Knopf>} />
          ) : (
            <Leerzustand symbol={CarFront} titel="Deine Garage ist noch leer" text="Leg deinen ersten Oldtimer an." aktion={<Knopf symbol={Plus} onPress={anlegen}>Fahrzeug anlegen</Knopf>} />
          )
        }
        renderItem={({ item }) => {
          const ampel = fahrzeugAmpel(item);
          return (
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/fahrzeug/[id]", params: { id: item.id } })} style={({ pressed }) => [karte, pressed && s.gedrueckt]}>
              <View>
                <Fahrzeugbild fahrzeug={item} style={s.foto} />
                <View style={[s.pille, { backgroundColor: f.leiste }]}>
                  <Txt art="stark" farbe="aufLeiste" numberOfLines={gross ? undefined : 2}>{item.marke} {item.modell}</Txt>
                </View>
              </View>
              <View style={[s.unter, gross && s.umbrechen]}>
                <Txt art="klein" farbe="text2" numberOfLines={gross ? undefined : 2} style={gross ? s.waechst : s.fuellt}>{[item.kennzeichen, kmText(item.kmStand)].filter(Boolean).join(" · ")}</Txt>
                {ampel !== "unbekannt" && <AmpelAnzeige ampel={ampel} />}
              </View>
            </Pressable>
          );
        }}
      />
    </Seite>
  );
}

const s = StyleSheet.create({
  oben: { gap: 16 },
  filterBreit: { flexDirection: "row", alignItems: "flex-end", gap: 16 },
  sortieren: { width: 320 },
  reihe: { gap: 16 },
  raster: { flexDirection: "row", gap: 16 },
  foto: { aspectRatio: 1.6 },
  pille: { position: "absolute", left: 16, bottom: 16, maxWidth: "88%", paddingHorizontal: 18, paddingVertical: 8, borderRadius: RADIUS.pille },
  unter: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 8, paddingTop: 10 },
  fuellt: { flex: 1 },
  umbrechen: { flexWrap: "wrap" },
  waechst: { flexGrow: 1, flexShrink: 1 },
  gedrueckt: { opacity: 0.85 },
});
