import { useState } from "react";
import { FlatList, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Camera, ImagePlus, Images, Star, Trash2, X } from "lucide-react-native";
import { MAX_BILDER, RADIUS, type Bild, type Fahrzeug } from "@oldtimer/shared";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { useApi, useBildLoeschen, useBilderOrdnen } from "@oldtimer/shared/hooks";
import { Bildschirm, Kopf } from "@/components/bildschirm";
import { useHochladen } from "@/components/fahrzeug/hochladen";
import { MitFahrzeug } from "@/components/fahrzeug/seitenzustand";
import { Bestaetigung } from "@/components/ui/blatt";
import { Fahrzeugbild } from "@/components/ui/fahrzeugbild";
import { AufKarte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { Leerzustand } from "@/components/ui/zustand";
import { ausGalerie, ausKamera, type Foto } from "@/lib/bildauswahl";
import { useNeu } from "@/lib/grenze";
import { RAND } from "@/lib/masse";
import { useFarben } from "@/lib/thema";

export default function Bilder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <MitFahrzeug id={id} titel="Bilder">{(f, neuLaden) => <Galerie f={f} neuLaden={neuLaden} />}</MitFahrzeug>;
}

function Galerie({ f, neuLaden }: { f: Fahrzeug; neuLaden: () => Promise<unknown> }) {
  const farben = useFarben(), neu = useNeu();
  const { alle, stand } = useHochladen();
  const [fehler, setFehler] = useState<string | null>(null);
  const [offen, setOffen] = useState<number | null>(null);
  const frei = MAX_BILDER - f.bilder.length;

  async function dazu(holen: () => Promise<Foto[]>) {
    const fotos = await holen();
    if (!fotos.length) return;
    setFehler(null);
    const schief = await alle(f.id, fotos);
    const gut = fotos.length - schief.length;
    if (schief.length) setFehler(`${schief.length} von ${fotos.length} Bildern nicht hochgeladen: ${[...new Set(schief)].join(" ")}`);
    if (gut) hinweis(gut === 1 ? "Bild gespeichert" : `${gut} Bilder gespeichert`);
  }

  return (
    <Bildschirm neuLaden={neuLaden}>
      <Kopf titel="Bilder" zurueck />
      <View style={s.zeile}>
        <Knopf symbol={ImagePlus} disabled={!!stand || frei <= 0} onPress={() => neu.eintrag(f.id, () => dazu(() => ausGalerie(frei)))} style={s.halb}>Aus Galerie</Knopf>
        <Knopf art="neben" symbol={Camera} disabled={!!stand || frei <= 0} onPress={() => neu.eintrag(f.id, () => dazu(ausKamera))} style={s.halb}>Kamera</Knopf>
      </View>
      {frei <= 0 && <Txt art="klein" farbe="text2">Mehr als {MAX_BILDER} Bilder je Fahrzeug gehen nicht.</Txt>}

      {stand && (
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: stand.gesamt, now: stand.nr - 1 }} accessibilityLiveRegion="polite">
          <Txt art="klein" style={s.fortschritt}>Bild {stand.nr} von {stand.gesamt} wird hochgeladen …</Txt>
          <View style={[s.bahn, { backgroundColor: farben.linie }]}>
            <View style={[s.voll, { backgroundColor: farben.akzentKraeftig, width: `${((stand.nr - 0.5) / stand.gesamt) * 100}%` }]} />
          </View>
        </View>
      )}
      {fehler && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive">{fehler}</Txt>}

      {f.bilder.length === 0 ? (
        !stand && <Leerzustand symbol={Images} titel="Noch keine Bilder" text="Das erste Bild wird das Titelbild." />
      ) : (
        <>
          <View style={s.raster}>
            {f.bilder.map((b, i) => (
              <Pressable key={b.id} accessibilityRole="imagebutton" accessibilityLabel={`Bild ${i + 1}${i === 0 ? ", Titelbild" : ""}, groß ansehen`} onPress={() => setOffen(i)} style={i === 0 ? s.ganz : s.kachel}>
                <Fahrzeugbild fahrzeug={f} bild={b} breite={i === 0 ? 1000 : 400} style={i === 0 ? s.titelbild : s.quadrat} />
              </Pressable>
            ))}
          </View>
          <Txt art="klein" farbe="text2">Oben steht das Titelbild. Tippe ein Bild an, um es zu ändern.</Txt>
        </>
      )}

      {offen != null && f.bilder.length > 0 && <Vollbild f={f} start={Math.min(offen, f.bilder.length - 1)} onSchliessen={() => setOffen(null)} />}
    </Bildschirm>
  );
}

function Vollbild({ f, start, onSchliessen }: { f: Fahrzeug; start: number; onSchliessen: () => void }) {
  const farben = useFarben(), rand = useSafeAreaInsets(), api = useApi();
  const { width } = useWindowDimensions();
  const ordnen = useBilderOrdnen(), loeschen = useBildLoeschen();
  const [nr, setNr] = useState(start), [hoehe, setHoehe] = useState(0);
  const [rueckfrage, setRueckfrage] = useState(false), [fehler, setFehler] = useState<string | null>(null);
  const index = Math.min(nr, f.bilder.length - 1);
  const bild = f.bilder[index] as Bild;

  async function alsTitelbild() {
    setFehler(null);
    try {
      await ordnen.mutateAsync({ id: f.id, ids: [bild.id, ...f.bilder.filter((b) => b.id !== bild.id).map((b) => b.id)] });
      hinweis("Titelbild geändert");
      onSchliessen();
    } catch (e) {
      setFehler(fehlerText(e));
    }
  }

  return (
    <Modal visible animationType="fade" onRequestClose={onSchliessen} statusBarTranslucent navigationBarTranslucent>
      <AufKarte value={false}>
        <View accessibilityViewIsModal style={[s.voll2, { backgroundColor: farben.hintergrund, paddingTop: Math.max(rand.top, 16), paddingBottom: Math.max(rand.bottom, RAND) }]}>
          <View style={s.kopf}>
            <Knopf art="neben" symbol={X} nurSymbol onPress={onSchliessen}>Schließen</Knopf>
            <Txt art="stark">{index + 1} von {f.bilder.length}</Txt>
            <View style={s.platz} />
          </View>
          <View style={s.fuellt} onLayout={(e) => setHoehe(e.nativeEvent.layout.height)}>
            {hoehe > 0 && (
              <FlatList
                horizontal pagingEnabled showsHorizontalScrollIndicator={false} data={f.bilder} keyExtractor={(b) => b.id}
                initialScrollIndex={index} getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
                onScroll={(e) => setNr(Math.max(0, Math.round(e.nativeEvent.contentOffset.x / width)))} scrollEventThrottle={32}
                renderItem={({ item, index: i }) => (
                  <Image
                    source={{ uri: api.bildUrl(item.id, 2000), headers: Platform.OS === "web" ? undefined : api.kopf() }}
                    contentFit="contain" accessible accessibilityLabel={`${f.marke} ${f.modell}, Bild ${i + 1}`} style={{ width, height: hoehe }}
                  />
                )}
              />
            )}
          </View>
          {fehler && <Txt art="klein" farbe="faellig" style={s.meldung}>{fehler}</Txt>}
          <View style={[s.zeile, s.aktionen]}>
            <Knopf symbol={Star} disabled={index === 0} laedt={ordnen.isPending} onPress={alsTitelbild} style={s.halb}>{index === 0 ? "Ist Titelbild" : "Als Titelbild"}</Knopf>
            <Knopf art="neben" symbol={Trash2} onPress={() => setRueckfrage(true)} style={s.halb}>Löschen</Knopf>
          </View>
          <Bestaetigung
            offen={rueckfrage} onSchliessen={() => setRueckfrage(false)} titel="Bild löschen?" text="Das lässt sich nicht rückgängig machen." knopf="Bild löschen"
            aktion={async () => {
              await loeschen.mutateAsync(bild.id);
              hinweis("Bild gelöscht");
              if (f.bilder.length === 1) onSchliessen();
            }}
          />
        </View>
      </AufKarte>
    </Modal>
  );
}

const s = StyleSheet.create({
  zeile: { flexDirection: "row", gap: 8 },
  halb: { flex: 1, minHeight: 52, paddingHorizontal: 12 },
  fortschritt: { marginBottom: 8 },
  bahn: { height: 8, borderRadius: RADIUS.pille, overflow: "hidden" },
  voll: { height: 8, borderRadius: RADIUS.pille },
  raster: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  ganz: { width: "100%" },
  kachel: { width: "48%" },
  titelbild: { aspectRatio: 16 / 11 },
  quadrat: { aspectRatio: 1 },
  voll2: { flex: 1 },
  kopf: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: RAND, paddingBottom: 12 },
  platz: { width: 44 },
  fuellt: { flex: 1 },
  meldung: { paddingHorizontal: RAND, paddingTop: 8 },
  aktionen: { paddingHorizontal: RAND, paddingTop: 12 },
});
