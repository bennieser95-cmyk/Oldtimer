import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { datumText, heuteIso, zahlText, type Tankung } from "@oldtimer/shared";
import { useEintragLoeschen, useFahrzeuge, useTankungAendern, useTankungNeu, useTankungen } from "@oldtimer/shared/hooks";
import { useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Formularseite } from "@/components/bildschirm";
import { nichtErkannt, type BelegModus } from "@/components/eintraege/beleg";
import { Loeschen, Vorgabe, useFahrzeugWahl, useSchliessen, useAenderungen } from "@/components/eintraege/gemeinsam";
import { Datumfeld } from "@/components/ui/datumfeld";
import { Schalter, Textfeld, Zahlfeld } from "@/components/ui/feld";
import { Txt } from "@/components/ui/txt";

export default function TankungFormular() {
  const { id, fahrzeugId } = useLocalSearchParams<{ id?: string; fahrzeugId?: string }>();
  const q = useTankungen(), autos = useFahrzeuge();
  if (id) return <Vorgabe titel="Tankung ändern" abfrage={q} finde={(l) => l.find((t) => t.id === id)}>{(t) => <Felder tankung={t} fahrzeugId={t.fahrzeugId} />}</Vorgabe>;
  if (!fahrzeugId) return <Felder />;
  // Erst mit geladenem Fahrzeug, sonst fehlt der Vorschlag für den km-Stand.
  return (
    <Vorgabe titel="Neue Tankung" abfrage={autos} finde={(l) => l.find((f) => f.id === fahrzeugId)}>
      {(f) => <Felder fahrzeugId={f.id} kmVorschlag={f.kmStand} />}
    </Vorgabe>
  );
}

export function Felder({ tankung: t, fahrzeugId, kmVorschlag, beleg }: { tankung?: Tankung; fahrzeugId?: string; kmVorschlag?: number; beleg?: BelegModus }) {
  const eigenesDatum = useState<string | null>(t?.datum ?? heuteIso());
  const [datum, setDatum] = beleg?.datum ?? eigenesDatum;
  const [kmStand, setKmStand] = useState<number | null>(t?.kmStand ?? kmVorschlag ?? null);
  const [liter, setLiter] = useState<number | null>(t?.liter ?? beleg?.werte.liter ?? null);
  const eigenerEuro = useState<number | null>(t ? t.betragCent / 100 : null);
  const [euro, setEuro] = beleg?.euro ?? eigenerEuro;
  const [vollgetankt, setVollgetankt] = useState(t?.vollgetankt ?? true);
  const [tankstelle, setTankstelle] = useState(t?.tankstelle ?? "");
  const [notiz, setNotiz] = useState(t?.notiz ?? "");
  const neu = useTankungNeu(), aendern = useTankungAendern(), loeschen = useEintragLoeschen("tankungen");
  const schliessen = useSchliessen();

  // Leer bleibt null und wird vom Server am Feld gemeldet. Math.round(null * 100) wäre 0 Euro.
  const werte = { datum: datum ?? "", kmStand: kmStand as number, liter: liter as number, betragCent: (euro == null ? null : Math.round(euro * 100)) as number, vollgetankt, tankstelle, notiz };
  const aenderungen = useAenderungen(werte);

  const f = useFormular(async () => {
    if (t) {
      const neues = aenderungen();
      if (neues) await aendern.mutateAsync({ id: t.id, ...neues });
    } else {
      await neu.mutateAsync({ fahrzeugId: auto, ...werte });
      if (beleg) return beleg.gespeichert(auto, `Tankbeleg ${datumText(werte.datum)}`);
    }
    hinweis("Gespeichert");
    schliessen();
  });
  const [auto, autoFeld] = useFahrzeugWahl(fahrzeugId, f.felder.fahrzeugId, beleg?.auto);
  const literpreis = liter && euro != null && liter > 0 && euro >= 0 ? `${zahlText(euro / liter, 3)} € je Liter` : null;

  return (
    <Formularseite titel={beleg ? "Beleg prüfen" : t ? "Tankung ändern" : "Neue Tankung"} formular={f} eingegeben={!!beleg} versteckt={beleg?.versteckt}>
      {beleg?.oben(f.laedt)}
      {autoFeld}
      <Datumfeld label="Datum" wert={datum} onWert={setDatum} fehler={f.felder.datum} hilfe={nichtErkannt(beleg, "datum", datum)} />
      <Zahlfeld label="Kilometerstand" einheit="km" wert={kmStand} onWert={setKmStand} fehler={f.felder.kmStand}
        hilfe={kmVorschlag != null && kmStand === kmVorschlag ? "Vorschlag: Stand am Fahrzeug. Bitte mit dem Tacho vergleichen." : beleg && kmStand == null ? "Steht nicht auf dem Beleg. Bitte am Tacho ablesen." : undefined} />
      <Zahlfeld label="Liter" einheit="l" wert={liter} onWert={setLiter} fehler={f.felder.liter} hilfe={nichtErkannt(beleg, "liter", liter)} />
      <Zahlfeld label="Betrag" einheit="€" wert={euro} onWert={setEuro} fehler={f.felder.betragCent} hilfe={nichtErkannt(beleg, "betragCent", euro)} />
      {literpreis && <Txt art="klein" farbe="text2" accessibilityLiveRegion="polite">{literpreis}</Txt>}
      <Schalter label="Vollgetankt" hilfe="Nur dann wird der Verbrauch berechnet." wert={vollgetankt} onWert={setVollgetankt} />
      <Textfeld label="Tankstelle" wert={tankstelle} onWert={setTankstelle} fehler={f.felder.tankstelle} />
      <Textfeld label="Notiz" mehrzeilig wert={notiz} onWert={setNotiz} fehler={f.felder.notiz} />
      {t && <Loeschen was="Tankung" titel={`Tankung vom ${t.datum.split("-").reverse().join(".")}`} aktion={() => loeschen.mutateAsync(t.id)} />}
    </Formularseite>
  );
}
