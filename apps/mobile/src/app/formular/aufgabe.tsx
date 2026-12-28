import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { TEXTE, heuteIso, type Aufgabe, type AufgabeEingabe } from "@oldtimer/shared";
import { useAufgabeAendern, useAufgabeNeu, useAufgaben, useEintragLoeschen } from "@oldtimer/shared/hooks";
import { useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Formularseite } from "@/components/bildschirm";
import { Loeschen, Vorgabe, useFahrzeugWahl, useSchliessen, useAenderungen } from "@/components/eintraege/gemeinsam";
import { Datumfeld } from "@/components/ui/datumfeld";
import { Auswahlfeld, Schalter, Textfeld } from "@/components/ui/feld";

export default function AufgabeFormular() {
  const { id, fahrzeugId } = useLocalSearchParams<{ id?: string; fahrzeugId?: string }>();
  const q = useAufgaben();
  if (!id) return <Felder fahrzeugId={fahrzeugId} />;
  return <Vorgabe titel="Aufgabe ändern" abfrage={q} finde={(l) => l.find((a) => a.id === id)}>{(a) => <Felder aufgabe={a} fahrzeugId={a.fahrzeugId} />}</Vorgabe>;
}

function Felder({ aufgabe: a, fahrzeugId }: { aufgabe?: Aufgabe; fahrzeugId?: string }) {
  const [titel, setTitel] = useState(a?.titel ?? "");
  const [beschreibung, setBeschreibung] = useState(a?.beschreibung ?? "");
  const [bereich, setBereich] = useState<AufgabeEingabe["bereich"]>(a?.bereich ?? "sonstiges");
  const [prioritaet, setPrioritaet] = useState<AufgabeEingabe["prioritaet"]>(a?.prioritaet ?? "mittel");
  const [faelligAm, setFaelligAm] = useState<string | null>(a?.faelligAm ?? null);
  const [erledigt, setErledigt] = useState(!!a?.erledigtAm);
  const neu = useAufgabeNeu(), aendern = useAufgabeAendern(), loeschen = useEintragLoeschen("aufgaben");
  const schliessen = useSchliessen();

  const werte = { titel, beschreibung, bereich, prioritaet, faelligAm, erledigtAm: erledigt ? (a?.erledigtAm ?? heuteIso()) : null };
  const aenderungen = useAenderungen(werte);

  const f = useFormular(async () => {
    if (a) {
      const neues = aenderungen();
      if (neues) await aendern.mutateAsync({ id: a.id, ...neues });
    } else await neu.mutateAsync({ fahrzeugId: auto, ...werte });
    hinweis("Gespeichert");
    schliessen();
  });
  const [auto, autoFeld] = useFahrzeugWahl(fahrzeugId, f.felder.fahrzeugId);

  return (
    <Formularseite titel={a ? "Aufgabe ändern" : "Neue Aufgabe"} formular={f}>
      {autoFeld}
      <Textfeld label="Was muss gemacht werden?" wert={titel} onWert={setTitel} fehler={f.felder.titel} />
      <Auswahlfeld label="Bereich" wert={bereich} onWert={(w) => setBereich(w!)} optionen={TEXTE.bereich} fehler={f.felder.bereich} />
      <Auswahlfeld label="Priorität" wert={prioritaet} onWert={(w) => setPrioritaet(w!)} optionen={TEXTE.prioritaet} fehler={f.felder.prioritaet} />
      <Datumfeld label="Fällig am" wert={faelligAm} onWert={setFaelligAm} fehler={f.felder.faelligAm} />
      <Textfeld label="Beschreibung" mehrzeilig wert={beschreibung} onWert={setBeschreibung} fehler={f.felder.beschreibung} />
      {a && <Schalter label="Erledigt" wert={erledigt} onWert={setErledigt} />}
      {a && <Loeschen was="Aufgabe" titel={a.titel} aktion={() => loeschen.mutateAsync(a.id)} />}
    </Formularseite>
  );
}
