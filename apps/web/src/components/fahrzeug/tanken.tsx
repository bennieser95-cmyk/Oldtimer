"use client";

import { useState } from "react";
import { Fuel, Pencil, Plus } from "lucide-react";
import { datumText, durchschnittsverbrauch, euroText, kmText, verbrauchJeTankung, zahlText, type Fahrzeug, type Tankung } from "@oldtimer/shared";
import { useTankungen } from "@oldtimer/shared/hooks";
import { BelegKnopf } from "@/components/eintraege/beleg";
import { Laden, useDialog } from "@/components/eintraege/gemeinsam";
import { TankungDialog } from "@/components/eintraege/tankung";
import { Abschnittstitel, Karte } from "@/components/ui/karte";
import { Knopf, KnopfLink } from "@/components/ui/knopf";
import { useSperre } from "@/components/stufe";

const ZUERST = 5;

export function TankenBereich({ fahrzeug }: { fahrzeug: Fahrzeug }) {
  const q = useTankungen(fahrzeug.id);
  const d = useDialog<Tankung>();
  const [alle, setAlle] = useState(false);
  const sperre = useSperre();
  return (
    <section aria-label="Tankprotokoll">
      <Abschnittstitel symbol={Fuel} aktion={<Knopf art="neben" symbol={Plus} nurSymbol onClick={() => sperre.neu(fahrzeug.id, d.oeffnen)}>Tankung eintragen</Knopf>}>Tankprotokoll</Abschnittstitel>
      <Laden q={q}>
        {(tankungen) => {
          const schnitt = durchschnittsverbrauch(tankungen);
          const je = verbrauchJeTankung(tankungen);
          return (
            <Karte className="tabular-nums">
              {!tankungen.length ? <p className="text-text2">Noch keine Tankung eingetragen.</p> : (
                <>
                  {schnitt == null
                    ? <p className="text-klein text-text2">Ein Durchschnitt entsteht ab zwei Volltankungen.</p>
                    : <p><span className="text-titel">{zahlText(schnitt, 1)}</span> <span className="text-klein text-text2">l/100 km im Durchschnitt</span></p>}
                  <table className="mt-3 w-full text-klein">
                    <thead>
                      <tr className="text-left text-mini text-text2">
                        <th scope="col" className="pb-1 font-medium">Datum</th>
                        <th scope="col" className="pb-1 text-right font-medium">Menge</th>
                        <th scope="col" className="pb-1 pl-2 text-right font-medium">l/100 km</th>
                        <th scope="col"><span className="sr-only">Aktion</span></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-linie border-t border-linie">
                      {(alle ? tankungen : tankungen.slice(0, ZUERST)).map((t) => {
                        const v = je.get(t.id);
                        return (
                          <tr key={t.id}>
                            <td className="py-2">
                              <span className="block font-medium">{datumText(t.datum)}</span>
                              <span className="block text-text2">{kmText(t.kmStand)}</span>
                            </td>
                            <td className="py-2 text-right">
                              <span className="block font-medium">{zahlText(t.liter, 1)} l</span>
                              <span className="block whitespace-nowrap text-text2">{euroText(t.betragCent)}</span>
                            </td>
                            <td className="py-2 pl-2 text-right font-medium">
                              {v != null ? zahlText(v, 1) : <span className="font-normal text-text2">{t.vollgetankt ? "–" : "Teil"}</span>}
                            </td>
                            <td className="w-11 py-2 text-right">
                              <Knopf art="still" symbol={Pencil} nurSymbol onClick={() => d.oeffnen(t)}>{`Tankung vom ${datumText(t.datum)} ändern`}</Knopf>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <BelegKnopf autos={[fahrzeug]} fahrzeugId={fahrzeug.id} />
                {tankungen.length > ZUERST && <Knopf art="neben" onClick={() => setAlle(!alle)} aria-expanded={alle}>{alle ? "Weniger anzeigen" : `Alle anzeigen (${tankungen.length})`}</Knopf>}
                <KnopfLink art="still" href={`/kosten?fahrzeug=${fahrzeug.id}`}>Alle Kosten ansehen</KnopfLink>
              </div>
            </Karte>
          );
        }}
      </Laden>
      {sperre.dialog}
      <TankungDialog offen={d.offen} eintrag={d.eintrag} fahrzeug={fahrzeug} onFertig={d.schliessen} />
    </section>
  );
}
