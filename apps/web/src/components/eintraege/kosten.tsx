"use client";

import { useState } from "react";
import { heuteIso, KOSTENARTEN, TEXTE, type Fahrzeug, type Kosten } from "@oldtimer/shared";
import { useEintragLoeschen, useKostenAendern, useKostenNeu } from "@oldtimer/shared/hooks";
import { geaendert, useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Dialog } from "@/components/ui/dialog";
import { Auswahlfeld, Datumfeld, Textfeld, Zahlfeld } from "@/components/ui/feld";
import { Fahrzeugwahl, Formular } from "./gemeinsam";
import { nichtErkannt, useKopf, type BelegModus } from "./kopf";

type Props = { eintrag?: Kosten; autos: Fahrzeug[]; fahrzeugId?: string; onFertig: () => void; beleg?: BelegModus };

const ARTEN = Object.fromEntries(KOSTENARTEN.map((k) => [k, TEXTE.kosten[k]])) as Record<(typeof KOSTENARTEN)[number], string>;

export function KostenFormular({ eintrag: k, autos, fahrzeugId, onFertig, beleg }: Props) {
  const { auto, datum, euro, setAuto, setDatum, setEuro } = useKopf(beleg, () => ({
    auto: k?.fahrzeugId ?? fahrzeugId ?? (autos.length === 1 ? autos[0]!.id : null), datum: k?.datum ?? heuteIso(), euro: k ? k.betragCent / 100 : null,
  }));
  const erkannt = beleg?.werte.art;
  const [kategorie, setKategorie] = useState<(typeof KOSTENARTEN)[number] | null>(k?.kategorie ?? (erkannt === "tankung" ? null : (erkannt ?? null)));
  const [beschreibung, setBeschreibung] = useState(k?.beschreibung ?? "");
  const neu = useKostenNeu(), aendern = useKostenAendern(), loeschen = useEintragLoeschen("kosten");
  const f = useFormular(async () => {
    const e = { datum: datum!, kategorie: kategorie!, betragCent: euro == null ? (null as unknown as number) : Math.round(euro * 100), beschreibung };
    if (k) await aendern.mutateAsync({ id: k.id, ...geaendert(e, k) });
    else await neu.mutateAsync({ ...e, fahrzeugId: auto ?? "" });
    if (beleg) return beleg.gespeichert(auto!, `Rechnung ${beschreibung.trim()}`.slice(0, 120));
    hinweis("Gespeichert");
    onFertig();
  });
  return (
    <Formular f={f} knopf={k ? "Änderungen speichern" : "Posten anlegen"} onFertig={onFertig}
      loeschen={k && { titel: "Posten löschen?", text: `„${k.beschreibung}“ wird endgültig gelöscht.`, aktion: () => loeschen.mutateAsync(k.id) }}>
      {!k && <div className="sm:col-span-2"><Fahrzeugwahl autos={autos} wert={auto} onWert={setAuto} fehler={f.felder.fahrzeugId && "Bitte ein Fahrzeug wählen"} /></div>}
      <Textfeld className="sm:col-span-2" label="Beschreibung" required autoFocus={!beleg} autoComplete="off" wert={beschreibung} onWert={setBeschreibung} fehler={f.felder.beschreibung} />
      <Zahlfeld label="Betrag" einheit="€" required wert={euro} onWert={setEuro} fehler={f.felder.betragCent} hilfe={nichtErkannt(beleg, "betragCent", euro)} />
      <Auswahlfeld label="Art" required optionen={ARTEN} wert={kategorie} onWert={setKategorie} fehler={f.felder.kategorie} hilfe={nichtErkannt(beleg, "art", kategorie)} />
      <Datumfeld label="Datum" required wert={datum} onWert={setDatum} fehler={f.felder.datum} hilfe={nichtErkannt(beleg, "datum", datum)} />
    </Formular>
  );
}

export function KostenDialog({ offen, ...rest }: Props & { offen: boolean }) {
  return (
    <Dialog offen={offen} onSchliessen={rest.onFertig} titel={rest.eintrag ? "Posten ändern" : "Neuer Posten"}>
      <KostenFormular {...rest} />
    </Dialog>
  );
}
