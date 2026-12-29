import { useState } from "react";
import { ActivityIndicator, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { FileImage, FileText, Folder, Plus } from "lucide-react-native";
import { TEXTE, datumText, heuteIso, zahlText, type Dokument } from "@oldtimer/shared";
import { useApi, useDokumente } from "@oldtimer/shared/hooks";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Bildschirm, Kopf } from "@/components/bildschirm";
import { Lesebreite } from "@/components/fahrzeug/seitenzustand";
import { StiftKnopf, Zeile } from "@/components/eintraege/gemeinsam";
import { Karte, Kreis } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { useNeu } from "@/lib/grenze";
import { Fehlerzustand, Leerzustand, Skeleton } from "@/components/ui/zustand";
import { dateiOeffnen } from "@/lib/mappe";
import { useFarben } from "@/lib/thema";

const groesse = (b: number) => (b < 1024 * 1024 ? `${zahlText(Math.max(1, b / 1024))} KB` : `${zahlText(b / 1024 / 1024, 1)} MB`);

export default function Dokumente() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter(), q = useDokumente(id);
  const grenze = useNeu();
  const neu = () => grenze.eintrag(id, () => router.push({ pathname: "/formular/dokument", params: { fahrzeugId: id } }));
  return (
    <Bildschirm kopf={<Kopf titel="Dokumente" zurueck aktionen={<Knopf symbol={Plus} nurSymbol onPress={neu}>Dokument hinzufügen</Knopf>} />} neuLaden={q.refetch}>
      <Lesebreite>
        {q.isPending ? (
          <Skeleton style={s.karte} />
        ) : q.isError && !q.data ? (
          <Fehlerzustand fehler={q.error} erneut={q.refetch} />
        ) : !q.data.length ? (
          <Leerzustand symbol={Folder} titel="Noch keine Dokumente" text="Leg Fahrzeugschein, Gutachten und Rechnungen als PDF oder Foto ab." aktion={<Knopf symbol={Plus} onPress={neu}>Dokument hinzufügen</Knopf>} />
        ) : (
          <Karte style={s.liste}>
            {q.data.map((d, i) => <DokumentZeile key={d.id} dokument={d} erste={i === 0} />)}
          </Karte>
        )}
      </Lesebreite>
    </Bildschirm>
  );
}

function DokumentZeile({ dokument: d, erste }: { dokument: Dokument; erste: boolean }) {
  const router = useRouter(), api = useApi(), f = useFarben();
  const [laedt, setLaedt] = useState(false);
  const oeffnen = async () => {
    if (laedt) return;
    setLaedt(true);
    try {
      await dateiOeffnen(api.dokumentUrl(d.id), d.id, d.titel, d.mime);
    } catch (e) {
      hinweis(fehlerText(e), "fehler");
    }
    setLaedt(false);
  };
  return (
    <Zeile
      erste={erste} label="Dokument öffnen" onPress={() => void oeffnen()}
      links={laedt ? <ActivityIndicator color={f.text} style={s.laedt} accessibilityLabel="Wird geladen" /> : <Kreis symbol={d.mime === "application/pdf" ? FileText : FileImage} />}
      aktion={<StiftKnopf label={`${d.titel} ändern`} onPress={() => router.push({ pathname: "/formular/dokument", params: { id: d.id, fahrzeugId: d.fahrzeugId } })} />}
    >
      <Txt art="stark" numberOfLines={2}>{d.titel}</Txt>
      <Txt art="klein" farbe="text2">{`${TEXTE.dokument[d.art]} · ${d.mime === "application/pdf" ? "PDF" : "Foto"} · ${groesse(d.groesse)}`}</Txt>
      <Txt art="klein" farbe="text2">{datumText(heuteIso(new Date(d.erstelltAm)))}</Txt>
    </Zeile>
  );
}

const s = StyleSheet.create({ karte: { height: 220 }, liste: { paddingVertical: 4 }, laedt: { width: 44, height: 44 } });
