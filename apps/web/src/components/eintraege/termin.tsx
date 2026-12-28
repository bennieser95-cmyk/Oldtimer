"use client";

import { useState } from "react";
import { TERMINARTEN, TEXTE, type Fahrzeug, type Termin } from "@oldtimer/shared";
import { useEintragLoeschen, useTerminAendern, useTerminNeu } from "@oldtimer/shared/hooks";
import { geaendert, useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Dialog } from "@/components/ui/dialog";
import { Auswahlfeld, Datumfeld, Mehrzeilig, Schalter, Textfeld } from "@/components/ui/feld";
import { Fahrzeugwahl, Formular } from "./gemeinsam";

type Props = { eintrag?: Termin; autos: Fahrzeug[]; fahrzeugId?: string; onFertig: () => void };

export const vorher = (tage: number) => (tage === 0 ? "Am selben Tag" : tage === 1 ? "1 Tag vorher" : `${tage} Tage vorher`);

function Inhalt({ eintrag: t, autos, fahrzeugId, onFertig }: Props) {
  const [auto, setAuto] = useState<string | null>(t?.fahrzeugId ?? fahrzeugId ?? (autos.length === 1 ? autos[0]!.id : null));
  const [titel, setTitel] = useState(t?.titel ?? "");
  const [art, setArt] = useState<(typeof TERMINARTEN)[number] | null>(t?.art ?? null);
  const [datum, setDatum] = useState<string | null>(t?.datum ?? null);
  const [uhrzeit, setUhrzeit] = useState(t?.uhrzeit ?? "");
  const [ort, setOrt] = useState(t?.ort ?? "");
  const [erinnerung, setErinnerung] = useState<number | null>(t ? t.erinnerungTage : 7);
  const [erledigt, setErledigt] = useState(t?.erledigt ?? false);
  const [notiz, setNotiz] = useState(t?.notiz ?? "");
  const neu = useTerminNeu(), aendern = useTerminAendern(), loeschen = useEintragLoeschen("termine");
  const f = useFormular(async () => {
    const e = { titel, art: art!, datum: datum!, uhrzeit: uhrzeit || null, ort: ort.trim() || null, erinnerungTage: erinnerung, erledigt, notiz: notiz.trim() || null };
    if (t) await aendern.mutateAsync({ id: t.id, ...geaendert(e, t) });
    else await neu.mutateAsync({ ...e, fahrzeugId: auto ?? "" });
    hinweis("Gespeichert");
    onFertig();
  });
  // Ein in der App gesetzter anderer Wert bleibt wählbar.
  const tage = [0, 1, 3, 7, 14, 30, ...(t?.erinnerungTage != null ? [t.erinnerungTage] : [])];
  return (
    <Formular f={f} knopf={t ? "Änderungen speichern" : "Termin anlegen"} onFertig={onFertig}
      loeschen={t && { titel: "Termin löschen?", text: `„${t.titel}“ wird endgültig gelöscht.`, aktion: () => loeschen.mutateAsync(t.id) }}>
      {!t && !fahrzeugId && <div className="sm:col-span-2"><Fahrzeugwahl autos={autos} wert={auto} onWert={setAuto} fehler={f.felder.fahrzeugId && "Bitte ein Fahrzeug wählen"} /></div>}
      <Textfeld className="sm:col-span-2" label="Titel" required autoFocus autoComplete="off" wert={titel} onWert={setTitel} fehler={f.felder.titel} />
      <Auswahlfeld label="Art" required optionen={TEXTE.termin} wert={art} onWert={setArt} fehler={f.felder.art} />
      <Datumfeld label="Datum" required wert={datum} onWert={setDatum} fehler={f.felder.datum} />
      <Textfeld label="Uhrzeit" type="time" wert={uhrzeit} onWert={setUhrzeit} fehler={f.felder.uhrzeit} />
      <Textfeld label="Ort" autoComplete="off" wert={ort} onWert={setOrt} fehler={f.felder.ort} />
      <Auswahlfeld className="sm:col-span-2" label="Erinnerung" leer="Keine Erinnerung" hilfe="Die Mitteilung kommt in der Handy-App." optionen={Object.fromEntries(tage.map((n) => [String(n), vorher(n)]))}
        wert={erinnerung == null ? null : String(erinnerung)} onWert={(v) => setErinnerung(v == null ? null : Number(v))} fehler={f.felder.erinnerungTage} />
      {t && <div className="sm:col-span-2"><Schalter label="Erledigt" wert={erledigt} onWert={setErledigt} /></div>}
      <Mehrzeilig className="sm:col-span-2" label="Notiz" rows={2} wert={notiz} onWert={setNotiz} fehler={f.felder.notiz} />
    </Formular>
  );
}

export function TerminDialog({ offen, ...rest }: Props & { offen: boolean }) {
  return (
    <Dialog offen={offen} onSchliessen={rest.onFertig} titel={rest.eintrag ? "Termin ändern" : "Neuer Termin"}>
      <Inhalt {...rest} />
    </Dialog>
  );
}
