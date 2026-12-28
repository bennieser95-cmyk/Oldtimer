"use client";

import { useState } from "react";
import { datumText, heuteIso, zahlText, type Fahrzeug, type Tankung } from "@oldtimer/shared";
import { useEintragLoeschen, useTankungAendern, useTankungNeu } from "@oldtimer/shared/hooks";
import { geaendert, useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Dialog } from "@/components/ui/dialog";
import { Datumfeld, Mehrzeilig, Schalter, Textfeld, Zahlfeld } from "@/components/ui/feld";
import { Fahrzeugwahl, Formular } from "./gemeinsam";
import { nichtErkannt, useKopf, type BelegModus } from "./kopf";

type Props = { eintrag?: Tankung; fahrzeug?: Fahrzeug; onFertig: () => void; beleg?: BelegModus };

/** Ohne `beleg` ist `fahrzeug` gesetzt. Mit `beleg` wird nichts vorbelegt, was nicht auf dem Beleg stand. */
export function TankungFormular({ eintrag: t, fahrzeug, onFertig, beleg }: Props) {
  const { auto, datum, euro, setAuto, setDatum, setEuro } = useKopf(beleg, () => ({ auto: fahrzeug?.id ?? null, datum: t?.datum ?? heuteIso(), euro: t ? t.betragCent / 100 : null }));
  const [kmStand, setKmStand] = useState<number | null>(t?.kmStand ?? (beleg ? null : (fahrzeug?.kmStand ?? null)));
  const [liter, setLiter] = useState<number | null>(t?.liter ?? beleg?.werte.liter ?? null);
  const [vollgetankt, setVollgetankt] = useState(t?.vollgetankt ?? true);
  const [tankstelle, setTankstelle] = useState(t?.tankstelle ?? "");
  const [notiz, setNotiz] = useState(t?.notiz ?? "");
  const neu = useTankungNeu(), aendern = useTankungAendern(), loeschen = useEintragLoeschen("tankungen");
  const f = useFormular(async () => {
    // Leeres Feld bleibt leer: Math.round(null * 100) wäre sonst still 0 €.
    const e = { datum: datum!, kmStand: kmStand!, liter: liter!, betragCent: euro == null ? (null as unknown as number) : Math.round(euro * 100), vollgetankt, tankstelle: tankstelle.trim() || null, notiz: notiz.trim() || null };
    if (t) await aendern.mutateAsync({ id: t.id, ...geaendert(e, t) });
    else await neu.mutateAsync({ ...e, fahrzeugId: auto ?? "" });
    if (beleg) return beleg.gespeichert(auto!, `Tankbeleg ${datumText(datum!)}`);
    hinweis("Gespeichert");
    onFertig();
  });
  const literpreis = liter && euro && liter > 0 ? euro / liter : null;
  return (
    <Formular f={f} knopf={t ? "Änderungen speichern" : "Tankung speichern"} onFertig={onFertig}
      loeschen={t && { titel: "Tankung löschen?", text: "Die Tankung verschwindet auch aus den Kosten. Der Kilometerstand des Fahrzeugs bleibt, wie er ist.", aktion: () => loeschen.mutateAsync(t.id) }}>
      {beleg && beleg.autos.length > 1 && <div className="sm:col-span-2"><Fahrzeugwahl autos={beleg.autos} wert={auto} onWert={setAuto} fehler={f.felder.fahrzeugId && "Bitte ein Fahrzeug wählen"} /></div>}
      <Datumfeld label="Datum" required wert={datum} onWert={setDatum} fehler={f.felder.datum} hilfe={nichtErkannt(beleg, "datum", datum)} />
      <Zahlfeld label="Kilometerstand" einheit="km" required wert={kmStand} onWert={setKmStand} fehler={f.felder.kmStand} />
      <Zahlfeld label="Liter" einheit="l" required autoFocus={!beleg} wert={liter} onWert={setLiter} fehler={f.felder.liter} hilfe={nichtErkannt(beleg, "liter", liter)} />
      <Zahlfeld label="Betrag" einheit="€" required wert={euro} onWert={setEuro} fehler={f.felder.betragCent} hilfe={literpreis ? `${zahlText(literpreis, 3)} € je Liter` : nichtErkannt(beleg, "betragCent", euro)} />
      <div className="sm:col-span-2"><Schalter label="Vollgetankt" hilfe="Nur Volltankungen ergeben einen Verbrauch" wert={vollgetankt} onWert={setVollgetankt} /></div>
      <Textfeld className="sm:col-span-2" label="Tankstelle" autoComplete="off" wert={tankstelle} onWert={setTankstelle} fehler={f.felder.tankstelle} />
      <Mehrzeilig className="sm:col-span-2" label="Notiz" rows={2} wert={notiz} onWert={setNotiz} fehler={f.felder.notiz} />
    </Formular>
  );
}

export function TankungDialog({ offen, fahrzeug, ...rest }: Omit<Props, "beleg"> & { offen: boolean }) {
  return (
    <Dialog offen={offen} onSchliessen={rest.onFertig} titel={rest.eintrag ? "Tankung ändern" : "Neue Tankung"}>
      {fahrzeug && <TankungFormular fahrzeug={fahrzeug} {...rest} />}
    </Dialog>
  );
}
