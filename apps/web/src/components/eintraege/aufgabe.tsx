"use client";

import { useState } from "react";
import { BEREICHE, PRIORITAETEN, TEXTE, type Aufgabe } from "@oldtimer/shared";
import { useAufgabeAendern, useAufgabeNeu, useEintragLoeschen } from "@oldtimer/shared/hooks";
import { geaendert, useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Dialog } from "@/components/ui/dialog";
import { Auswahlfeld, Datumfeld, Mehrzeilig, Textfeld } from "@/components/ui/feld";
import { Formular } from "./gemeinsam";

type Props = { eintrag?: Aufgabe; fahrzeugId: string; onFertig: () => void };

function Inhalt({ eintrag: a, fahrzeugId, onFertig }: Props) {
  const [titel, setTitel] = useState(a?.titel ?? "");
  const [beschreibung, setBeschreibung] = useState(a?.beschreibung ?? "");
  const [bereich, setBereich] = useState<(typeof BEREICHE)[number] | null>(a?.bereich ?? null);
  const [prioritaet, setPrioritaet] = useState<(typeof PRIORITAETEN)[number] | null>(a?.prioritaet ?? "mittel");
  const [faelligAm, setFaelligAm] = useState(a?.faelligAm ?? null);
  const neu = useAufgabeNeu(), aendern = useAufgabeAendern(), loeschen = useEintragLoeschen("aufgaben");
  const f = useFormular(async () => {
    const e = { titel, beschreibung: beschreibung.trim() || null, bereich: bereich!, prioritaet: prioritaet!, faelligAm };
    if (a) await aendern.mutateAsync({ id: a.id, ...geaendert(e, a) });
    else await neu.mutateAsync({ ...e, fahrzeugId });
    hinweis("Gespeichert");
    onFertig();
  });
  return (
    <Formular f={f} knopf={a ? "Änderungen speichern" : "Aufgabe anlegen"} onFertig={onFertig}
      loeschen={a && { titel: "Aufgabe löschen?", text: `„${a.titel}“ wird endgültig gelöscht.`, aktion: () => loeschen.mutateAsync(a.id) }}>
      <Textfeld className="sm:col-span-2" label="Was muss gemacht werden?" required autoFocus autoComplete="off" wert={titel} onWert={setTitel} fehler={f.felder.titel} />
      <Auswahlfeld label="Bereich" required optionen={TEXTE.bereich} wert={bereich} onWert={setBereich} fehler={f.felder.bereich} />
      <Auswahlfeld label="Priorität" required optionen={TEXTE.prioritaet} wert={prioritaet} onWert={setPrioritaet} fehler={f.felder.prioritaet} />
      <Datumfeld label="Fällig am" wert={faelligAm} onWert={setFaelligAm} fehler={f.felder.faelligAm} />
      <Mehrzeilig className="sm:col-span-2" label="Beschreibung" wert={beschreibung} onWert={setBeschreibung} fehler={f.felder.beschreibung} />
    </Formular>
  );
}

export function AufgabeDialog({ offen, ...rest }: Props & { offen: boolean }) {
  return (
    <Dialog offen={offen} onSchliessen={rest.onFertig} titel={rest.eintrag ? "Aufgabe ändern" : "Neue Aufgabe"}>
      <Inhalt {...rest} />
    </Dialog>
  );
}
