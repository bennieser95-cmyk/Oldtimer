import { ScrollView, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useRouter, type Href } from "expo-router";
import { CalendarDays, CarFront, ChevronRight, CircleAlert, Plus, Route, Wrench } from "lucide-react-native";
import {
  RADIUS, TEXTE, anstehend, datumText, fahrzeugAmpel, heuteIso, offeneAufgaben, pruefpunkte, tageBis, ueberfaellig, zahlText,
  type Fahrzeug,
} from "@oldtimer/shared";
import { fehlerText } from "@oldtimer/shared/formular";
import { useAufgaben, useFahrzeuge, useTermine } from "@oldtimer/shared/hooks";
import { Bildschirm, useBreit, useListenrand } from "@/components/bildschirm";
import { useGewaehlt } from "@/components/fahrzeug/gewaehlt";
import { sortiert, gruss } from "@oldtimer/shared";
import { AmpelAnzeige, Balkenanzeige } from "@/components/ui/anzeige";
import { Chip } from "@/components/ui/auswahl";
import { Fahrzeugbild } from "@/components/ui/fahrzeugbild";
import { Karte, Kreis, Wertkarte, useGross } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { Fehlerzustand, Leerzustand, Skeleton } from "@/components/ui/zustand";
import { authClient } from "@/lib/auth";
import { useNeu } from "@/lib/grenze";
import { useFarben } from "@/lib/thema";

export default function Start() {
  const router = useRouter();
  const q = useFahrzeuge(), termine = useTermine(), aufgaben = useAufgaben();
  const [gewaehlt, waehlen] = useGewaehlt();
  const seite = useListenrand().paddingHorizontal;
  // Foto neben den Werten erst quer: Hochkant auf dem iPad bliebe es klein und die halbe Seite leer.
  const breit = useWindowDimensions().width >= 1000;
  const vorname = authClient.useSession().data?.user.name.trim().split(/\s+/)[0];
  const neuLaden = () => Promise.all([q.refetch(), termine.refetch(), aufgaben.refetch()]);

  const liste = sortiert(q.data ?? [], "marke");
  const f = liste.find((x) => x.id === gewaehlt) ?? liste[0];

  return (
    <Bildschirm mitLeiste neuLaden={neuLaden}>
      <View accessible accessibilityRole="header">
        <Txt farbe="text2">{`${gruss(new Date().getHours())},`}</Txt>
        <Txt art="titel" numberOfLines={1}>{vorname ?? " "}</Txt>
      </View>

      {q.isPending || gewaehlt === undefined ? (
        <View style={breit ? s.nebeneinander : s.untereinander}>
          <View style={[s.zeile, breit && s.fuellt]}><Skeleton style={{ width: 80, height: 260 }} /><Skeleton style={{ flex: 1, height: 260 }} /></View>
          <Skeleton style={[s.foto, breit && s.fuellt]} />
        </View>
      ) : q.isError && !q.data ? (
        <Fehlerzustand fehler={q.error} erneut={q.refetch} />
      ) : !f ? (
        <Leerzustand
          symbol={CarFront} titel="Deine Garage ist noch leer" text="Leg deinen ersten Oldtimer an. Marke, Modell, km-Stand und Kraftstoff reichen."
          aktion={<Knopf symbol={Plus} onPress={() => router.push("/formular/fahrzeug")}>Fahrzeug anlegen</Knopf>}
        />
      ) : (
        <>
          {liste.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[s.chips, { marginHorizontal: -seite }]} contentContainerStyle={[s.chipsInhalt, { paddingHorizontal: seite }]}>
              {liste.map((x) => <Chip key={x.id} aktiv={x.id === f.id} onPress={() => waehlen(x.id)}>{`${x.marke} ${x.modell}`}</Chip>)}
            </ScrollView>
          )}
          <Inhalt
            f={f}
            termine={(termine.data ?? []).filter((t) => t.fahrzeugId === f.id)}
            aufgaben={(aufgaben.data ?? []).filter((a) => a.fahrzeugId === f.id)}
            termineDa={!!termine.data}
            // Ohne die Aufgaben fehlte sonst still ein Teil von „Überfällig“.
            fehler={[termine, aufgaben].find((x) => x.isError && !x.data)?.error}
            erneut={neuLaden}
          />
        </>
      )}
    </Bildschirm>
  );
}

function Inhalt({ f, termine, aufgaben, termineDa, fehler, erneut }: {
  f: Fahrzeug; termineDa: boolean; fehler: unknown; erneut: () => unknown;
  termine: NonNullable<ReturnType<typeof useTermine>["data"]>; aufgaben: NonNullable<ReturnType<typeof useAufgaben>["data"]>;
}) {
  const router = useRouter(), farben = useFarben(), neu = useNeu();
  const { width, fontScale } = useWindowDimensions(), breit = width >= 1000, gross = useGross();
  // Große Schrift auf dem Handy: Kacheln untereinander und der Termin über die ganze Breite, sonst bricht „Hauptuntersuchung“ im Wort.
  const eng = gross && width < 500;
  const pilleMittig = useBreit();
  const heute = heuteIso();
  const params = { id: f.id };
  const zumFahrzeug = () => router.push({ pathname: "/fahrzeug/[id]", params });
  const technik = { pathname: "/fahrzeug/[id]/technik", params } as const;
  const termineSeite = { pathname: "/fahrzeug/[id]/termine", params } as const;
  const naechster = anstehend(termine, heute)[0];
  const ampel = fahrzeugAmpel(f, heute);

  const faellig: { titel: string; ziel: Href }[] = [
    ...pruefpunkte(f, heute).filter((p) => p.ampel === "faellig").map((p) => ({ titel: p.titel, ziel: technik })),
    ...ueberfaellig(termine, heute).map((t) => ({ titel: t.titel, ziel: termineSeite })),
    ...offeneAufgaben(aufgaben).filter((a) => a.faelligAm && a.faelligAm < heute).map((a) => ({ titel: a.titel, ziel: { pathname: "/fahrzeug/[id]/aufgaben" as const, params } })),
  ];
  const tage = naechster ? tageBis(naechster.datum, heute) : 0;

  const terminKarte = fehler ? (
    <Karte style={[s.termin, eng && s.natuerlich]}>
      <Txt art="klein" farbe="faellig" accessibilityLiveRegion="polite">{fehlerText(fehler)}</Txt>
      <Knopf art="neben" onPress={() => { void erneut(); }}>Erneut versuchen</Knopf>
    </Karte>
  ) : !termineDa ? (
    <Skeleton style={eng ? s.skelett : s.fuellt} />
  ) : (
    <Pressable
      accessibilityRole="button"
      onPress={() => (naechster ? router.push(termineSeite) : neu.eintrag(f.id, () => router.push(`/formular/termin?fahrzeugId=${f.id}`)))}
      style={({ pressed }) => [!eng && s.fuellt, pressed && s.gedrueckt]}
    >
      <Karte style={[s.termin, eng && s.natuerlich]}>
        <Kreis symbol={naechster ? CalendarDays : Plus} />
        <View>
          <Txt art="stark" numberOfLines={gross ? undefined : 2}>{naechster?.titel ?? "Termin eintragen"}</Txt>
          <Txt art="klein" farbe="text2" numberOfLines={gross ? undefined : 2}>
            {naechster
              ? `${datumText(naechster.datum)}, ${tage === 0 ? "heute" : tage === 1 ? "morgen" : `in ${tage} Tagen`}`
              : "Kein Termin geplant"}
          </Txt>
        </View>
      </Karte>
    </Pressable>
  );

  return (
    <>
      {faellig.length > 0 && (
        <Pressable accessibilityRole="button" onPress={() => (faellig.length === 1 ? router.push(faellig[0]!.ziel) : zumFahrzeug())} style={({ pressed }) => pressed && s.gedrueckt}>
          <Karte style={s.warnung}>
            <CircleAlert size={24} color={farben.faellig} />
            <View style={s.fuellt}>
              <Txt art="stark" farbe="faellig">{faellig.length === 1 ? "Überfällig" : `${faellig.length} Dinge sind überfällig`}</Txt>
              <Txt art="klein" numberOfLines={gross ? undefined : 2}>{faellig.map((x) => x.titel).join(", ")}</Txt>
            </View>
            <ChevronRight size={20} color={farben.text2} />
          </Karte>
        </Pressable>
      )}

      {/* Breit stehen das Foto links und die Werte rechts (row-reverse), der Aufbau bleibt derselbe. */}
      <View style={breit ? s.nebeneinander : s.untereinander}>
        <View style={[s.zeile, breit && s.fuellt]}>
          <Balkenanzeige prozent={f.tankstandPct} titel="Tank" />
          <View style={s.spalte}>
            <View style={[s.werte, eng && s.gestapelt]}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Kilometerstand ${zahlText(f.kmStand)}, Datenblatt öffnen`} onPress={() => router.push({ pathname: "/fahrzeug/[id]/datenblatt", params })} style={({ pressed }) => [!eng && s.fuellt, pressed && s.gedrueckt]}>
                <Wertkarte symbol={Route} wert={zahlText(f.kmStand)} titel="Kilometer" style={eng && s.natuerlich} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Zustand: ${TEXTE.ampel[ampel]}, Technik öffnen`} onPress={() => router.push(technik)} style={({ pressed }) => [!eng && s.fuellt, pressed && s.gedrueckt]}>
                <Karte style={[s.zustand, eng && s.natuerlich]}>
                  <Kreis symbol={Wrench} />
                  <View>
                    {ampel === "unbekannt" ? <Txt art="zahl">–</Txt> : <AmpelAnzeige ampel={ampel} />}
                    <Txt art="klein" farbe="text2">Technik</Txt>
                  </View>
                </Karte>
              </Pressable>
            </View>

            {!eng && terminKarte}
          </View>
        </View>
        {eng && terminKarte}

        <View style={breit && s.fotoQuer}>
          <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Foto, ${f.marke} ${f.modell} öffnen`} onPress={zumFahrzeug}>
            <Fahrzeugbild fahrzeug={f} style={[s.foto, pilleMittig && !breit && s.fotoHoch]} />
          </Pressable>
          <Knopf art="pille" symbol={CarFront} onPress={zumFahrzeug} style={pilleMittig ? s.pilleBreit : s.pille}>Zum Fahrzeug</Knopf>
        </View>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  untereinander: { gap: 16 },
  nebeneinander: { flexDirection: "row-reverse", alignItems: "flex-start", gap: 24 },
  zeile: { flexDirection: "row", gap: 16 },
  spalte: { flex: 1, gap: 12 },
  werte: { flexDirection: "row", gap: 12 },
  fuellt: { flex: 1 },
  gestapelt: { flexDirection: "column" },
  skelett: { height: 140 },
  natuerlich: { flexGrow: 0, flexShrink: 0, flexBasis: "auto" },
  chips: { flexGrow: 0 },
  chipsInhalt: { gap: 8 },
  warnung: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  zustand: { flex: 1, justifyContent: "space-between", gap: 24, padding: 14 },
  termin: { flex: 1, justifyContent: "space-between", gap: 16, padding: 14, borderRadius: RADIUS.karte },
  foto: { aspectRatio: 16 / 11 },
  // iPad hochkant: etwas flacher, damit „Zum Fahrzeug“ über der Leiste bleibt.
  fotoHoch: { aspectRatio: 1.6 },
  fotoQuer: { flex: 1.5 },
  pille: { position: "absolute", left: 16, right: 16, bottom: 16 },
  pilleBreit: { position: "absolute", bottom: 16, alignSelf: "center", width: "90%", maxWidth: 360 },
  gedrueckt: { opacity: 0.8 },
});
