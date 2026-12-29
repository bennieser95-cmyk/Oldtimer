import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Bell, CalendarDays, CircleAlert, Plus } from "lucide-react-native";
import { MONATE, TEXTE, anstehend, datumText, heuteIso, ueberfaellig, type Fahrzeug, type Termin } from "@oldtimer/shared";
import { useFahrzeuge, useTerminAendern, useTermine } from "@oldtimer/shared/hooks";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Segment } from "@/components/ui/auswahl";
import { Abschnittstitel, Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { Fehlerzustand, Leerzustand, Skeleton } from "@/components/ui/zustand";
import { useNeu } from "@/lib/grenze";
import { useFarben } from "@/lib/thema";
import { Haken, Zeile, fahrzeugName } from "./gemeinsam";

const ANSICHT = { offen: "Offen", erledigt: "Erledigt" };
const monatText = (iso: string) => `${MONATE[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;

/** Überfällige zuerst, dann nach Monat. Erledigte neueste zuerst. */
function gruppen(termine: Termin[], erledigt: boolean) {
  const liste = erledigt ? termine.filter((t) => t.erledigt).sort((a, b) => b.datum.localeCompare(a.datum)) : anstehend(termine);
  const aus = new Map<string, Termin[]>();
  const spaet = erledigt ? [] : ueberfaellig(termine).reverse();
  if (spaet.length) aus.set("Überfällig", spaet);
  for (const t of liste) aus.set(monatText(t.datum), [...(aus.get(monatText(t.datum)) ?? []), t]);
  return [...aus];
}

/** Ohne `fahrzeugId` die Termine aller Fahrzeuge, mit Fahrzeugname in der Zeile. */
export function TerminListe({ fahrzeugId }: { fahrzeugId?: string }) {
  const q = useTermine(fahrzeugId), autos = useFahrzeuge();
  const [ansicht, setAnsicht] = useState<keyof typeof ANSICHT>("offen");
  const grenze = useNeu();
  const neu = () => grenze.eintrag(fahrzeugId, () => router.push({ pathname: "/formular/termin", params: fahrzeugId ? { fahrzeugId } : {} }));
  const router = useRouter();

  if (q.isPending) return <View style={s.rahmen}><Skeleton style={s.umschalter} /><Skeleton style={s.karte} /><Skeleton style={s.karte} /></View>;
  if (q.isError && !q.data) return <Fehlerzustand fehler={q.error} erneut={q.refetch} style={s.rahmen} />;
  if (!q.data.length)
    return <Leerzustand style={s.rahmen} symbol={CalendarDays} titel="Noch keine Termine" text="Trag Hauptuntersuchung, Service oder Treffen ein und lass dich erinnern." aktion={<Knopf symbol={Plus} onPress={neu}>Termin anlegen</Knopf>} />;

  const alle = gruppen(q.data, ansicht === "erledigt");
  return (
    <View style={s.rahmen}>
      <Segment label="Termine anzeigen" optionen={ANSICHT} wert={ansicht} onWert={setAnsicht} />
      {!alle.length && <Leerzustand symbol={CalendarDays} titel={ansicht === "offen" ? "Alles erledigt" : "Noch nichts erledigt"} text={ansicht === "offen" ? "Gerade steht kein Termin an." : "Abgehakte Termine landen hier."} />}
      {alle.map(([titel, termine]) => (
        <View key={titel}>
          <Abschnittstitel symbol={titel === "Überfällig" ? CircleAlert : undefined}>{titel}</Abschnittstitel>
          <Karte style={s.liste}>
            {termine.map((t, i) => <TerminZeile key={t.id} termin={t} erste={i === 0} fahrzeug={fahrzeugId ? undefined : autos.data?.find((f) => f.id === t.fahrzeugId)} />)}
          </Karte>
        </View>
      ))}
    </View>
  );
}

function TerminZeile({ termin: t, fahrzeug, erste }: { termin: Termin; fahrzeug?: Fahrzeug; erste: boolean }) {
  const router = useRouter(), aendern = useTerminAendern(), f = useFarben();
  const an = aendern.isPending ? !t.erledigt : t.erledigt;
  const spaet = !t.erledigt && t.datum < heuteIso();
  const zusatz = [TEXTE.termin[t.art], fahrzeug && fahrzeugName(fahrzeug), t.ort].filter(Boolean).join(" · ");
  const umschalten = () =>
    aendern.mutate({ id: t.id, erledigt: !t.erledigt }, { onSuccess: () => hinweis(t.erledigt ? "Wieder offen" : "Erledigt"), onError: (e) => hinweis(fehlerText(e), "fehler") });
  return (
    <Zeile
      erste={erste} label="Termin ändern"
      links={<Haken an={an} laedt={aendern.isPending} label={`${t.titel} erledigt`} onPress={umschalten} />}
      rechts={t.erinnerungTage != null && !t.erledigt ? <View accessible accessibilityLabel="Mit Erinnerung"><Bell size={18} color={f.text2} /></View> : undefined}
      onPress={() => router.push({ pathname: "/formular/termin", params: { id: t.id, fahrzeugId: t.fahrzeugId } })}
    >
      <Txt art="stark">{t.titel}</Txt>
      <Txt art="klein" farbe={spaet ? "faellig" : "text2"}>{`${datumText(t.datum)}${t.uhrzeit ? `, ${t.uhrzeit} Uhr` : ""}${spaet ? " · überfällig" : ""}`}</Txt>
      <Txt art="klein" farbe="text2">{zusatz}</Txt>
    </Zeile>
  );
}

// Begrenzte Breite: Quer auf dem iPad wären die Zeilen sonst kaum zu lesen.
const s = StyleSheet.create({ rahmen: { width: "100%", maxWidth: 720, alignSelf: "center", gap: 16 }, umschalter: { height: 52 }, karte: { height: 180 }, liste: { paddingVertical: 4 } });
