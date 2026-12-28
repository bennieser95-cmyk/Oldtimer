import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import type { Fahrzeug, FahrzeugEingabe } from "@oldtimer/shared";
import { useFahrzeugAendern, useFahrzeuge } from "@oldtimer/shared/hooks";
import { useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Formularseite } from "@/components/bildschirm";
import { Vorgabe, useSchliessen, useAenderungen } from "@/components/eintraege/gemeinsam";
import { Datumfeld } from "@/components/ui/datumfeld";
import { Textfeld, Zahlfeld } from "@/components/ui/feld";

type Feld = keyof FahrzeugEingabe;
/** [Schema-Feld, Beschriftung, Art]. „zahl:km“ heißt Zahlfeld mit Einheit km. */
const BEREICHE: Record<string, { titel: string; felder: [Feld, string, string][] }> = {
  reifen: { titel: "Reifen", felder: [
    ["reifenGroesse", "Reifengröße", "text"],
    ["druckSollVorne", "Solldruck vorne", "zahl:bar"], ["druckSollHinten", "Solldruck hinten", "zahl:bar"],
    ["druckIstVorne", "Gemessen vorne", "zahl:bar"], ["druckIstHinten", "Gemessen hinten", "zahl:bar"],
    ["druckGemessenAm", "Gemessen am", "datum"],
    ["reifenBaujahrVorne", "Reifen Baujahr vorne", "zahl:"], ["reifenBaujahrHinten", "Reifen Baujahr hinten", "zahl:"],
  ] },
  tank: { titel: "Tank", felder: [["tankvolumenL", "Tankvolumen", "zahl:l"], ["tankstandPct", "Tankstand", "zahl:%"]] },
  motor: { titel: "Motor", felder: [
    ["motorcode", "Motorcode", "text"], ["motorBaujahr", "Motor Baujahr", "zahl:"], ["motorKm", "Laufleistung Motor", "zahl:km"],
    ["motorUeberholtAm", "Überholt am", "datum"], ["oelSorte", "Ölsorte", "text"], ["oelwechselAm", "Letzter Ölwechsel am", "datum"],
    ["oelwechselKm", "Kilometerstand beim Ölwechsel", "zahl:km"], ["oelIntervallKm", "Intervall in Kilometern", "zahl:km"],
    ["oelIntervallMonate", "Intervall in Monaten", "zahl:Monate"],
  ] },
  hu: { titel: "Hauptuntersuchung", felder: [["huFaelligAm", "Fällig am", "datum"]] },
};

export default function TechnikFormular() {
  const { fahrzeugId, bereich = "reifen" } = useLocalSearchParams<{ fahrzeugId: string; bereich?: string }>();
  const q = useFahrzeuge();
  const b = BEREICHE[bereich] ?? BEREICHE.reifen!;
  return <Vorgabe titel={b.titel} abfrage={q} finde={(l) => l.find((f) => f.id === fahrzeugId)}>{(f) => <Felder fahrzeug={f} {...b} />}</Vorgabe>;
}

function Felder({ fahrzeug, titel, felder }: { fahrzeug: Fahrzeug; titel: string; felder: [Feld, string, string][] }) {
  // Nur die Felder dieses Bereichs schicken, der Rest bleibt unberührt.
  const [werte, setWerte] = useState<Record<string, string | number | null>>(() => Object.fromEntries(felder.map(([name]) => [name, fahrzeug[name] ?? null])));
  const aendern = useFahrzeugAendern();
  const aenderungen = useAenderungen(werte);
  const schliessen = useSchliessen();
  const f = useFormular(async () => {
    const neues = aenderungen();
    if (neues) await aendern.mutateAsync({ id: fahrzeug.id, ...neues });
    hinweis("Gespeichert");
    schliessen();
  });
  const setze = (name: Feld) => (w: string | number | null) => setWerte((v) => ({ ...v, [name]: w }));
  return (
    <Formularseite titel={titel} formular={f}>
      {felder.map(([name, label, art]) => {
        const gemeinsam = { label, fehler: f.felder[name] };
        if (art === "datum") return <Datumfeld key={name} {...gemeinsam} wert={werte[name] as string | null} onWert={setze(name)} />;
        if (art === "text") return <Textfeld key={name} {...gemeinsam} wert={(werte[name] as string | null) ?? ""} onWert={setze(name)} />;
        return <Zahlfeld key={name} {...gemeinsam} einheit={art.slice(5) || undefined} wert={werte[name] as number | null} onWert={setze(name)} />;
      })}
    </Formularseite>
  );
}
