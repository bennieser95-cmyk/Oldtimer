"use client";

import { useState } from "react";
import { FileText, Pencil } from "lucide-react";
import { datumText, kmText, kwAusPs, saisonText, TEXTE, zahlText, type Fahrzeug } from "@oldtimer/shared";
import { Abschnittstitel, Datenliste, Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { AendernDialog } from "./formular";

export function Datenblatt({ fahrzeug: f }: { fahrzeug: Fahrzeug }) {
  const [aendern, setAendern] = useState(false);
  return (
    <>
      <Abschnittstitel symbol={FileText} aktion={<Knopf art="neben" symbol={Pencil} nurSymbol onClick={() => setAendern(true)}>Datenblatt bearbeiten</Knopf>}>Datenblatt</Abschnittstitel>
      <Karte className="py-2 tabular-nums">
        <Datenliste zeilen={[
          ["Marke", f.marke],
          ["Modell", f.modell],
          ["Kennzeichen", f.kennzeichen],
          ["Kilometerstand", kmText(f.kmStand)],
          ["Baujahr", f.baujahr],
          ["Erstzulassung", f.erstzulassung && datumText(f.erstzulassung)],
          ["Zustandsnote", f.zustand],
          ["Getriebe", f.getriebe && TEXTE.getriebe[f.getriebe]],
          ["Leistung (PS)", f.leistungPs && `${zahlText(f.leistungPs)} PS`],
          ["Leistung (kW)", f.leistungPs && `${zahlText(kwAusPs(f.leistungPs))} kW`],
          ["Kraftstoff", TEXTE.kraftstoff[f.kraftstoff]],
          ["Tank", f.tankvolumenL && `${zahlText(f.tankvolumenL, f.tankvolumenL % 1 ? 1 : 0)} l`],
          ["Hubraum", f.hubraumCcm && `${zahlText(f.hubraumCcm)} ccm`],
          ["Zylinder", f.zylinder],
          ["Farbe", f.farbe],
          ["FIN", f.fin],
          ["Saison", saisonText(f.saisonVon, f.saisonBis)],
          ["Notizen", f.notizen && <span className="block text-left whitespace-pre-line">{f.notizen}</span>],
        ]} />
      </Karte>
      <AendernDialog fahrzeug={f} offen={aendern} onSchliessen={() => setAendern(false)} />
    </>
  );
}
