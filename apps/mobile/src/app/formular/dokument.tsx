import { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Camera, FileText, Images } from "lucide-react-native";
import { DOKUMENT_MIMES, MAX_DOKUMENT_BYTES, TEXTE, zahlText, type Dokument, type DokumentEingabe } from "@oldtimer/shared";
import { useDokumentAendern, useDokumentNeu, useDokumente, useEintragLoeschen } from "@oldtimer/shared/hooks";
import { useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Formularseite } from "@/components/bildschirm";
import { Loeschen, Vorgabe, useFahrzeugWahl, useSchliessen, useAenderungen } from "@/components/eintraege/gemeinsam";
import { Auswahlfeld, Textfeld } from "@/components/ui/feld";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { alsDatei } from "@/lib/mappe";

export default function DokumentFormular() {
  const { id, fahrzeugId } = useLocalSearchParams<{ id?: string; fahrzeugId?: string }>();
  const q = useDokumente();
  if (!id) return <Felder fahrzeugId={fahrzeugId} />;
  return <Vorgabe titel="Dokument ändern" abfrage={q} finde={(l) => l.find((d) => d.id === id)}>{(d) => <Felder dokument={d} fahrzeugId={d.fahrzeugId} />}</Vorgabe>;
}

type Auswahl = { uri: string; name: string; mime: string };
const LANGE_SEITE = 2500;

/** Der Server nimmt kein HEIC: Jedes Foto wird zu einem JPEG, große werden verkleinert. */
async function alsJpeg(uri: string, name: string): Promise<Auswahl> {
  let bild = await ImageManipulator.manipulate(uri).renderAsync();
  if (Math.max(bild.width, bild.height) > LANGE_SEITE)
    bild = await ImageManipulator.manipulate(bild).resize(bild.width >= bild.height ? { width: LANGE_SEITE } : { height: LANGE_SEITE }).renderAsync();
  const fertig = await bild.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  return { uri: fertig.uri, name, mime: "image/jpeg" };
}

const ohneEndung = (name: string) => name.replace(/\.[a-z0-9]{2,5}$/i, "");

function Felder({ dokument: d, fahrzeugId }: { dokument?: Dokument; fahrzeugId?: string }) {
  const [titel, setTitel] = useState(d?.titel ?? "");
  const [art, setArt] = useState<DokumentEingabe["art"]>(d?.art ?? "rechnung");
  const [auswahl, setAuswahl] = useState<Auswahl | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [liest, setLiest] = useState(false);
  const neu = useDokumentNeu(), aendern = useDokumentAendern(), loeschen = useEintragLoeschen("dokumente");
  const schliessen = useSchliessen();
  const aenderungen = useAenderungen({ titel, art });

  const f = useFormular(async () => {
    if (d) {
      const neues = aenderungen();
      if (neues) await aendern.mutateAsync({ id: d.id, ...neues });
    }
    else {
      if (!auswahl) return setProblem("Bitte zuerst eine Datei oder ein Foto wählen.");
      await neu.mutateAsync({ fahrzeugId: auto, titel, art, datei: await alsDatei(auswahl.uri, auswahl.name, auswahl.mime) });
    }
    hinweis("Gespeichert");
    schliessen();
  });
  const [auto, autoFeld] = useFahrzeugWahl(fahrzeugId, f.felder.fahrzeugId);

  /** Öffnet eine Auswahl des Systems. Der Dateiname wird zum Vorschlag für den Titel. */
  async function holen(quelle: () => Promise<{ datei: Auswahl; vorschlag?: string } | string | null>) {
    setProblem(null);
    setLiest(true);
    try {
      const r = await quelle();
      if (typeof r === "string") {
        setProblem(r);
        setAuswahl(null);
      }
      else if (r) {
        setAuswahl(r.datei);
        setTitel((t) => t || (r.vorschlag ?? ""));
      }
    } catch {
      setProblem("Die Datei konnte nicht gelesen werden. Bitte eine andere wählen.");
    }
    setLiest(false);
  }

  const datei = () => holen(async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: [...DOKUMENT_MIMES, "image/heic", "image/heif"], copyToCacheDirectory: true });
    const a = r.canceled ? null : r.assets[0];
    if (!a) return null;
    const vorschlag = ohneEndung(a.name).slice(0, 120);
    if (a.mimeType === "application/pdf" || /\.pdf$/i.test(a.name)) {
      // Fotos werden unten verkleinert, ein PDF geht unverändert hoch.
      if ((a.size ?? 0) > MAX_DOKUMENT_BYTES) return `Die Datei ist ${zahlText(a.size! / 1024 / 1024, 1)} MB groß. Möglich sind höchstens ${MAX_DOKUMENT_BYTES / 1024 / 1024} MB.`;
      return { datei: { uri: a.uri, name: a.name, mime: "application/pdf" }, vorschlag };
    }
    if (a.mimeType?.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(a.name)) return { datei: await alsJpeg(a.uri, a.name), vorschlag };
    return "Nur PDF oder Fotos sind möglich.";
  });

  const foto = (kamera: boolean) => holen(async () => {
    if (kamera && !(await ImagePicker.requestCameraPermissionsAsync()).granted)
      return "Die App darf die Kamera nicht benutzen. Erlaube den Zugriff in den Einstellungen deines Handys.";
    const r = await (kamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ["images"], quality: 1 });
    const a = r.canceled ? null : r.assets[0];
    return a ? { datei: await alsJpeg(a.uri, a.fileName ?? "Foto") } : null;
  });

  const meldung = problem ?? f.felder.datei;
  return (
    <Formularseite titel={d ? "Dokument ändern" : "Neues Dokument"} formular={f} eingegeben={!!auswahl}>
      {autoFeld}
      {!d && (
        <View style={s.quellen}>
          <Knopf art="neben" symbol={FileText} laedt={liest} onPress={datei}>PDF oder Datei wählen</Knopf>
          {Platform.OS !== "web" && <Knopf art="neben" symbol={Camera} disabled={liest} onPress={() => foto(true)}>Foto aufnehmen</Knopf>}
          <Knopf art="neben" symbol={Images} disabled={liest} onPress={() => foto(false)}>Aus der Galerie</Knopf>
          {auswahl && <Txt art="klein" accessibilityLiveRegion="polite">{`Ausgewählt: ${auswahl.mime === "application/pdf" ? auswahl.name : "Foto"}`}</Txt>}
          {meldung && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive">{meldung}</Txt>}
        </View>
      )}
      <Textfeld label="Titel" wert={titel} onWert={setTitel} fehler={f.felder.titel} />
      <Auswahlfeld label="Art" wert={art} onWert={(w) => setArt(w!)} optionen={TEXTE.dokument} fehler={f.felder.art} />
      {d && <Loeschen was="Dokument" titel={d.titel} aktion={() => loeschen.mutateAsync(d.id)} />}
    </Formularseite>
  );
}

const s = StyleSheet.create({ quellen: { gap: 8 } });
