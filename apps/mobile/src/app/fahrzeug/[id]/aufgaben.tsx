import { useState } from "react";
import { StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ListChecks, Plus } from "lucide-react-native";
import { TEXTE, datumText, heuteIso, offeneAufgaben, type Aufgabe } from "@oldtimer/shared";
import { useAufgabeAendern, useAufgaben } from "@oldtimer/shared/hooks";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Bildschirm, Kopf } from "@/components/bildschirm";
import { Lesebreite } from "@/components/fahrzeug/seitenzustand";
import { Haken, Zeile } from "@/components/eintraege/gemeinsam";
import { Segment } from "@/components/ui/auswahl";
import { Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { useNeu } from "@/lib/grenze";
import { Fehlerzustand, Leerzustand, Skeleton } from "@/components/ui/zustand";

export default function Aufgaben() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter(), q = useAufgaben(id);
  const [ansicht, setAnsicht] = useState<"offen" | "erledigt">("offen");
  const grenze = useNeu();
  const neu = () => grenze.eintrag(id, () => router.push({ pathname: "/formular/aufgabe", params: { fahrzeugId: id } }));
  const offen = offeneAufgaben(q.data ?? []);
  const erledigt = (q.data ?? []).filter((a) => a.erledigtAm).sort((a, b) => b.erledigtAm!.localeCompare(a.erledigtAm!));
  const liste = ansicht === "offen" ? offen : erledigt;

  return (
    <Bildschirm kopf={<Kopf titel="Aufgaben" zurueck aktionen={<Knopf symbol={Plus} nurSymbol onPress={neu}>Aufgabe anlegen</Knopf>} />} neuLaden={q.refetch}>
      <Lesebreite>
        {q.isPending ? (
          <><Skeleton style={s.umschalter} /><Skeleton style={s.karte} /></>
        ) : q.isError && !q.data ? (
          <Fehlerzustand fehler={q.error} erneut={q.refetch} />
        ) : !q.data.length ? (
          <Leerzustand symbol={ListChecks} titel="Noch keine Aufgaben" text="Schreib auf, was am Fahrzeug gemacht werden muss." aktion={<Knopf symbol={Plus} onPress={neu}>Aufgabe anlegen</Knopf>} />
        ) : (
          <>
            <Segment label="Aufgaben anzeigen" optionen={{ offen: `Offen (${offen.length})`, erledigt: `Erledigt (${erledigt.length})` }} wert={ansicht} onWert={setAnsicht} />
            {liste.length ? (
              <Karte style={s.liste}>
                {liste.map((a, i) => <AufgabeZeile key={a.id} aufgabe={a} erste={i === 0} />)}
              </Karte>
            ) : (
              <Leerzustand symbol={ListChecks} titel={ansicht === "offen" ? "Alles erledigt" : "Noch nichts erledigt"} text={ansicht === "offen" ? "Gerade steht nichts an." : "Abgehakte Aufgaben landen hier."} />
            )}
          </>
        )}
      </Lesebreite>
    </Bildschirm>
  );
}

function AufgabeZeile({ aufgabe: a, erste }: { aufgabe: Aufgabe; erste: boolean }) {
  const router = useRouter(), aendern = useAufgabeAendern();
  const spaet = !a.erledigtAm && !!a.faelligAm && a.faelligAm < heuteIso();
  const wann = a.erledigtAm ? `Erledigt am ${datumText(a.erledigtAm)}` : a.faelligAm ? `${spaet ? "Überfällig seit" : "Fällig am"} ${datumText(a.faelligAm)}` : null;
  const umschalten = () =>
    aendern.mutate({ id: a.id, erledigtAm: a.erledigtAm ? null : heuteIso() }, { onSuccess: () => hinweis(a.erledigtAm ? "Wieder offen" : "Erledigt"), onError: (e) => hinweis(fehlerText(e), "fehler") });
  return (
    <Zeile
      erste={erste} label="Aufgabe ändern"
      links={<Haken an={aendern.isPending ? !a.erledigtAm : !!a.erledigtAm} laedt={aendern.isPending} label={`${a.titel} erledigt`} onPress={umschalten} />}
      onPress={() => router.push({ pathname: "/formular/aufgabe", params: { id: a.id, fahrzeugId: a.fahrzeugId } })}
    >
      <Txt art="stark">{a.titel}</Txt>
      <Txt art="klein" farbe="text2">{`${TEXTE.bereich[a.bereich]} · Priorität ${TEXTE.prioritaet[a.prioritaet].toLowerCase()}`}</Txt>
      {wann && <Txt art="klein" farbe={spaet ? "faellig" : "text2"}>{wann}</Txt>}
    </Zeile>
  );
}

const s = StyleSheet.create({ umschalter: { height: 52 }, karte: { height: 240 }, liste: { paddingVertical: 4 } });
