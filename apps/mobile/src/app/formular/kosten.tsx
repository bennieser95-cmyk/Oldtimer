import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { TEXTE, heuteIso, type Kosten, type KostenEingabe } from "@oldtimer/shared";
import { useEintragLoeschen, useKosten, useKostenAendern, useKostenNeu } from "@oldtimer/shared/hooks";
import { useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Formularseite } from "@/components/bildschirm";
import { nichtErkannt, type BelegModus } from "@/components/eintraege/beleg";
import { Loeschen, Vorgabe, useFahrzeugWahl, useSchliessen, useAenderungen } from "@/components/eintraege/gemeinsam";
import { Datumfeld } from "@/components/ui/datumfeld";
import { Auswahlfeld, Textfeld, Zahlfeld } from "@/components/ui/feld";

// Kraftstoff kommt aus dem Tankprotokoll und lässt sich hier nicht wählen.
const { kraftstoff: _, ...ARTEN } = TEXTE.kosten;

export default function KostenFormular() {
  const { id, fahrzeugId } = useLocalSearchParams<{ id?: string; fahrzeugId?: string }>();
  const q = useKosten();
  if (!id) return <Felder fahrzeugId={fahrzeugId} />;
  return <Vorgabe titel="Kosten ändern" abfrage={q} finde={(l) => l.find((k) => k.id === id)}>{(k) => <Felder kosten={k} fahrzeugId={k.fahrzeugId} />}</Vorgabe>;
}

export function Felder({ kosten: k, fahrzeugId, beleg }: { kosten?: Kosten; fahrzeugId?: string; beleg?: BelegModus }) {
  const [beschreibung, setBeschreibung] = useState(k?.beschreibung ?? "");
  const eigenerEuro = useState<number | null>(k ? k.betragCent / 100 : null);
  const [euro, setEuro] = beleg?.euro ?? eigenerEuro;
  // Aus einem Beleg wird nie eine Art geraten.
  const erkannt = beleg?.werte.art;
  const [kategorie, setKategorie] = useState<KostenEingabe["kategorie"] | null>(
    beleg ? (erkannt && erkannt !== "tankung" ? erkannt : null) : (k?.kategorie ?? "werkstatt"));
  const eigenesDatum = useState<string | null>(k?.datum ?? heuteIso());
  const [datum, setDatum] = beleg?.datum ?? eigenesDatum;
  const neu = useKostenNeu(), aendern = useKostenAendern(), loeschen = useEintragLoeschen("kosten");
  const schliessen = useSchliessen();

  const werte = { beschreibung, kategorie: kategorie!, datum: datum ?? "", betragCent: (euro == null ? null : Math.round(euro * 100)) as number };
  const aenderungen = useAenderungen(werte);

  const f = useFormular(async () => {
    if (k) {
      const neues = aenderungen();
      if (neues) await aendern.mutateAsync({ id: k.id, ...neues });
    } else {
      await neu.mutateAsync({ fahrzeugId: auto, ...werte });
      if (beleg) return beleg.gespeichert(auto, `Rechnung ${beschreibung.trim()}`);
    }
    hinweis("Gespeichert");
    schliessen();
  });
  const [auto, autoFeld] = useFahrzeugWahl(fahrzeugId, f.felder.fahrzeugId, beleg?.auto);

  return (
    <Formularseite titel={beleg ? "Beleg prüfen" : k ? "Kosten ändern" : "Neue Kosten"} formular={f} eingegeben={!!beleg} versteckt={beleg?.versteckt}>
      {beleg?.oben(f.laedt)}
      {autoFeld}
      <Textfeld label="Beschreibung" wert={beschreibung} onWert={setBeschreibung} fehler={f.felder.beschreibung} />
      <Zahlfeld label="Betrag" einheit="€" wert={euro} onWert={setEuro} fehler={f.felder.betragCent} hilfe={nichtErkannt(beleg, "betragCent", euro)} />
      <Auswahlfeld label="Art" wert={kategorie} onWert={(w) => setKategorie(w!)} optionen={ARTEN} fehler={f.felder.kategorie} hilfe={nichtErkannt(beleg, "art", kategorie)} />
      <Datumfeld label="Datum" wert={datum} onWert={setDatum} fehler={f.felder.datum} hilfe={nichtErkannt(beleg, "datum", datum)} />
      {k && <Loeschen was="Kosten" titel={k.beschreibung} aktion={() => loeschen.mutateAsync(k.id)} />}
    </Formularseite>
  );
}
