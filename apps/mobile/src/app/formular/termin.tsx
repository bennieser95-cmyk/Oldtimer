import { useState } from "react";
import { Linking, Platform } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { BellOff } from "lucide-react-native";
import { TEXTE, datumText, erinnerungAm, heuteIso, plusTage, type Termin, type TerminEingabe } from "@oldtimer/shared";
import { useEintragLoeschen, useTerminAendern, useTerminNeu, useTermine } from "@oldtimer/shared/hooks";
import { useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Formularseite } from "@/components/bildschirm";
import { Loeschen, Vorgabe, useFahrzeugWahl, useSchliessen, useAenderungen } from "@/components/eintraege/gemeinsam";
import { Datumfeld } from "@/components/ui/datumfeld";
import { Auswahlfeld, Schalter, Textfeld } from "@/components/ui/feld";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { erlaubnisHolen } from "@/lib/erinnerungen";

const TAGE: Record<string, string> = {
  "0": "Am selben Tag", "1": "1 Tag vorher", "3": "3 Tage vorher", "7": "7 Tage vorher", "14": "14 Tage vorher", "30": "30 Tage vorher",
};

export default function TerminFormular() {
  const { id, fahrzeugId } = useLocalSearchParams<{ id?: string; fahrzeugId?: string }>();
  const q = useTermine();
  if (!id) return <Felder fahrzeugId={fahrzeugId} />;
  return <Vorgabe titel="Termin ändern" abfrage={q} finde={(l) => l.find((t) => t.id === id)}>{(t) => <Felder termin={t} fahrzeugId={t.fahrzeugId} />}</Vorgabe>;
}

function Felder({ termin: t, fahrzeugId }: { termin?: Termin; fahrzeugId?: string }) {
  const [titel, setTitel] = useState(t?.titel ?? "");
  const [art, setArt] = useState<TerminEingabe["art"]>(t?.art ?? "service");
  const [datum, setDatum] = useState<string | null>(t?.datum ?? null);
  const [uhrzeit, setUhrzeit] = useState<string | null>(t?.uhrzeit ?? null);
  const [ort, setOrt] = useState(t?.ort ?? "");
  const [tage, setTage] = useState<number | null>(t?.erinnerungTage ?? null);
  const [erledigt, setErledigt] = useState(t?.erledigt ?? false);
  const [notiz, setNotiz] = useState(t?.notiz ?? "");
  const [verweigert, setVerweigert] = useState(false);
  const neu = useTerminNeu(), aendern = useTerminAendern(), loeschen = useEintragLoeschen("termine");
  const schliessen = useSchliessen();

  const werte = { titel, art, datum: datum ?? "", uhrzeit, ort, erinnerungTage: tage, erledigt, notiz };
  const aenderungen = useAenderungen(werte);

  const f = useFormular(async () => {
    // Auch beim Ändern fragen: die Erinnerung kann vom Desktop stammen.
    if (tage != null && !erledigt) await erlaubnisHolen();
    if (t) {
      const neues = aenderungen();
      if (neues) await aendern.mutateAsync({ id: t.id, ...neues });
    } else await neu.mutateAsync({ fahrzeugId: auto, ...werte });
    hinweis("Gespeichert");
    schliessen();
  });
  const [auto, autoFeld] = useFahrzeugWahl(fahrzeugId, f.felder.fahrzeugId);

  const waehlen = async (wert: string | null) => {
    setTage(wert == null ? null : Number(wert));
    setVerweigert(wert != null && !(await erlaubnisHolen()));
  };
  const zeitpunkt = datum && tage != null ? erinnerungAm({ datum, erinnerungTage: tage, erledigt } as Termin) : null;
  const wann = !datum || tage == null || erledigt ? undefined
    : zeitpunkt ? `Mitteilung am ${datumText(heuteIso(zeitpunkt))} um 9 Uhr${Platform.OS === "web" ? " auf dem Handy" : ""}.`
    : `Der ${datumText(plusTage(datum, -tage))}, 9 Uhr, ist vorbei. Es kommt keine Mitteilung.`;

  return (
    <Formularseite titel={t ? "Termin ändern" : "Neuer Termin"} formular={f}>
      {autoFeld}
      <Textfeld label="Titel" wert={titel} onWert={setTitel} fehler={f.felder.titel} />
      <Auswahlfeld label="Art" wert={art} onWert={(w) => setArt(w!)} optionen={TEXTE.termin} fehler={f.felder.art} />
      <Datumfeld label="Datum" wert={datum} onWert={setDatum} fehler={f.felder.datum} />
      <Datumfeld label="Uhrzeit" art="zeit" wert={uhrzeit} onWert={setUhrzeit} fehler={f.felder.uhrzeit} />
      <Textfeld label="Ort" wert={ort} onWert={setOrt} fehler={f.felder.ort} />
      <Auswahlfeld label="Erinnerung" leer="Keine Erinnerung" wert={tage == null ? null : String(tage)} onWert={waehlen}
        optionen={tage != null && !(tage in TAGE) ? { ...TAGE, [tage]: `${tage} Tage vorher` } : TAGE} fehler={f.felder.erinnerungTage} hilfe={wann} />
      {verweigert && (
        <>
          <Txt art="klein" farbe="bald" accessibilityLiveRegion="polite">
            Mitteilungen sind für diese App ausgeschaltet. Der Termin wird gespeichert, erinnern kann die App dich erst, wenn du sie in den Einstellungen erlaubst.
          </Txt>
          <Knopf art="neben" symbol={BellOff} onPress={() => void Linking.openSettings()}>Einstellungen öffnen</Knopf>
        </>
      )}
      {t && <Schalter label="Erledigt" wert={erledigt} onWert={setErledigt} />}
      <Textfeld label="Notiz" mehrzeilig wert={notiz} onWert={setNotiz} fehler={f.felder.notiz} />
      {t && <Loeschen was="Termin" titel={t.titel} aktion={() => loeschen.mutateAsync(t.id)} />}
    </Formularseite>
  );
}
