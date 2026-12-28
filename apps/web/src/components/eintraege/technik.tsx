"use client";

import { useState } from "react";
import { heuteIso, type Fahrzeug, type FahrzeugEingabe } from "@oldtimer/shared";
import { useFahrzeugAendern } from "@oldtimer/shared/hooks";
import { useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Dialog } from "@/components/ui/dialog";
import { Datumfeld, Textfeld, Zahlfeld } from "@/components/ui/feld";
import { Formular } from "./gemeinsam";

type Feld = [name: keyof FahrzeugEingabe, label: string, art: "zahl" | "text" | "datum", einheit?: string];

const GRUPPEN = {
  reifen: {
    titel: "Reifen bearbeiten",
    felder: [
      ["druckIstVorne", "Druck vorne, gemessen", "zahl", "bar"], ["druckIstHinten", "Druck hinten, gemessen", "zahl", "bar"],
      ["druckSollVorne", "Solldruck vorne", "zahl", "bar"], ["druckSollHinten", "Solldruck hinten", "zahl", "bar"],
      ["druckGemessenAm", "Gemessen am", "datum"], ["reifenGroesse", "Reifengröße", "text"],
      ["reifenBaujahrVorne", "Reifenbaujahr vorne", "zahl"], ["reifenBaujahrHinten", "Reifenbaujahr hinten", "zahl"],
    ],
  },
  tank: { titel: "Tank bearbeiten", felder: [["tankstandPct", "Tankstand", "zahl", "%"], ["tankvolumenL", "Tankvolumen", "zahl", "l"]] },
  motor: {
    titel: "Motor bearbeiten",
    felder: [["motorcode", "Motorcode", "text"], ["motorBaujahr", "Baujahr des Motors", "zahl"], ["motorKm", "Laufleistung des Motors", "zahl", "km"], ["motorUeberholtAm", "Überholt am", "datum"]],
  },
  oel: {
    titel: "Öl bearbeiten",
    felder: [
      ["oelSorte", "Ölsorte", "text"], ["oelwechselAm", "Letzter Ölwechsel", "datum"], ["oelwechselKm", "Kilometerstand beim Wechsel", "zahl", "km"],
      ["oelIntervallKm", "Intervall in Kilometern", "zahl", "km"], ["oelIntervallMonate", "Intervall in Monaten", "zahl", "Monate"],
    ],
  },
  hu: { titel: "Hauptuntersuchung bearbeiten", felder: [["huFaelligAm", "Nächste HU fällig am", "datum"]] },
} satisfies Record<string, { titel: string; felder: Feld[] }>;

export type TechnikGruppe = keyof typeof GRUPPEN;
type Werte = Record<string, string | number | null>;

function Inhalt({ fahrzeug, gruppe, onFertig }: { fahrzeug: Fahrzeug; gruppe: TechnikGruppe; onFertig: () => void }) {
  const felder = GRUPPEN[gruppe].felder as Feld[];
  const [anfang] = useState<Werte>(() => Object.fromEntries(felder.map(([n, , art]) => [n, (fahrzeug[n] as string | number | null) ?? (art === "text" ? "" : null)])));
  const [w, setW] = useState(anfang);
  const aendern = useFahrzeugAendern();
  const f = useFormular(async () => {
    // Nur Geändertes senden, damit parallel in der App Gespeichertes nicht überschrieben wird.
    const neu = Object.fromEntries(felder.filter(([n]) => !Object.is(w[n], anfang[n])).map(([n, , art]) => [n, art === "text" ? String(w[n]).trim() || null : w[n]]));
    if (Object.keys(neu).length) {
      await aendern.mutateAsync({ id: fahrzeug.id, ...neu });
      hinweis("Gespeichert");
    }
    onFertig();
  });
  return (
    <Formular f={f} onFertig={onFertig}>
      {felder.map(([n, label, art, einheit], i) => {
        const p = { key: n, label, fehler: f.felder[n], autoFocus: i === 0 };
        const setze = (v: string | number | null) => setW((alt) => ({ ...alt, [n]: v }));
        if (art === "zahl") return <Zahlfeld {...p} key={n} einheit={einheit} wert={w[n] as number | null} onWert={setze} />;
        if (art === "datum") return <Datumfeld {...p} key={n} wert={w[n] as string | null} onWert={setze} />;
        return <Textfeld {...p} key={n} autoComplete="off" wert={w[n] as string} onWert={setze} />;
      })}
    </Formular>
  );
}

export function TechnikDialog({ offen, fahrzeug, gruppe = "reifen", onFertig }: { offen: boolean; fahrzeug: Fahrzeug; gruppe?: TechnikGruppe; onFertig: () => void }) {
  return (
    <Dialog offen={offen} onSchliessen={onFertig} titel={GRUPPEN[gruppe].titel}>
      <Inhalt fahrzeug={fahrzeug} gruppe={gruppe} onFertig={onFertig} />
    </Dialog>
  );
}

function OelInhalt({ fahrzeug, onFertig }: { fahrzeug: Fahrzeug; onFertig: () => void }) {
  const [datum, setDatum] = useState<string | null>(heuteIso());
  const [km, setKm] = useState<number | null>(fahrzeug.kmStand);
  const aendern = useFahrzeugAendern();
  const f = useFormular(async () => {
    await aendern.mutateAsync({ id: fahrzeug.id, oelwechselAm: datum, oelwechselKm: km });
    hinweis("Ölwechsel gespeichert");
    onFertig();
  });
  return (
    <Formular f={f} knopf="Ölwechsel speichern" onFertig={onFertig}>
      <p className="text-text2 sm:col-span-2">Wann und bei welchem Stand wurde das Öl gewechselt? Die alten Angaben werden ersetzt.</p>
      <Datumfeld label="Datum" wert={datum} onWert={setDatum} fehler={f.felder.oelwechselAm} />
      <Zahlfeld label="Kilometerstand" einheit="km" wert={km} onWert={setKm} fehler={f.felder.oelwechselKm} />
    </Formular>
  );
}

export function OelwechselDialog({ offen, fahrzeug, onFertig }: { offen: boolean; fahrzeug: Fahrzeug; onFertig: () => void }) {
  return (
    <Dialog offen={offen} onSchliessen={onFertig} titel="Ölwechsel erledigt">
      <OelInhalt fahrzeug={fahrzeug} onFertig={onFertig} />
    </Dialog>
  );
}
