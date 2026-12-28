"use client";

import { useState, type CSSProperties } from "react";
import { CarFront, Fuel, Pencil, Plus, Wallet } from "lucide-react";
import { datumText, euroText, kostenUebersicht, MONATE, TEXTE, zahlText, type Fahrzeug, type Kosten, type Kostenart, type Tankung } from "@oldtimer/shared";
import { useFahrzeuge, useKosten, useTankungen } from "@oldtimer/shared/hooks";
import { BelegKnopf } from "@/components/eintraege/beleg";
import { autoName, Laden, useDialog } from "@/components/eintraege/gemeinsam";
import { KostenDialog } from "@/components/eintraege/kosten";
import { TankungDialog } from "@/components/eintraege/tankung";
import { Seitenkopf } from "@/components/seitenkopf";
import { Auswahlfeld } from "@/components/ui/feld";
import { Karte } from "@/components/ui/karte";
import { Knopf, KnopfLink } from "@/components/ui/knopf";
import { Leerzustand } from "@/components/ui/zustand";
import { useSperre } from "@/components/stufe";

const ZUERST = 15;

export function KostenSeite({ fahrzeug, beleg }: { fahrzeug?: string; beleg?: boolean }) {
  const autos = useFahrzeuge();
  const d = useDialog<Kosten>();
  const [auto, setAuto] = useState(fahrzeug ?? null);
  const gewaehlt = autos.data?.find((a) => a.id === auto);
  const sperre = useSperre();
  const frei = (autos.data ?? []).filter((a) => !sperre.gesperrt.has(a.id));

  function waehlen(id: string | null) {
    setAuto(id);
    window.history.replaceState(null, "", id ? `/kosten?fahrzeug=${id}` : "/kosten");
  }

  return (
    <>
      <Seitenkopf titel="Kosten" aktionen={autos.data?.length ? (
        <>
          <BelegKnopf autos={autos.data} fahrzeugId={gewaehlt?.id} sofort={beleg} />
          <Knopf symbol={Plus} onClick={() => sperre.neu(gewaehlt?.id, d.oeffnen)}>Posten anlegen</Knopf>
        </>
      ) : undefined} />
      <Laden q={autos} className="h-96">
        {(fahrzeuge) => !fahrzeuge.length
          ? <Leerzustand symbol={CarFront} titel="Noch kein Fahrzeug" text="Kosten gehören zu einem Fahrzeug. Lege zuerst eines an." aktion={<KnopfLink href="/garage">Zur Garage</KnopfLink>} />
          : <Uebersicht autos={fahrzeuge} auto={gewaehlt?.id} onAuto={waehlen} onAendern={d.oeffnen} />}
      </Laden>
      {sperre.dialog}
      <KostenDialog offen={d.offen} eintrag={d.eintrag} autos={frei} fahrzeugId={gewaehlt?.id} onFertig={d.schliessen} />
    </>
  );
}

type Posten = { id: string; datum: string; cent: number; art: Kostenart; text: string; fahrzeugId: string } & ({ kosten: Kosten; tankung?: never } | { tankung: Tankung; kosten?: never });

function Uebersicht({ autos, auto, onAuto, onAendern }: { autos: Fahrzeug[]; auto?: string; onAuto: (id: string | null) => void; onAendern: (k: Kosten) => void }) {
  const kosten = useKosten(auto);
  const tankungen = useTankungen(auto);
  const tank = useDialog<Tankung>();
  const [jahr, setJahr] = useState<number>();
  const [alle, setAlle] = useState(false);

  const heuer = new Date().getFullYear();
  const vorhanden = [...(kosten.data ?? []), ...(tankungen.data ?? [])].map((e) => +e.datum.slice(0, 4));
  const jahre = [...new Set([heuer, ...vorhanden])].sort((a, b) => b - a);
  // Ohne eigene Wahl das laufende Jahr. Ist es noch leer, das jüngste davor: im Januar steht sonst nichts da.
  const j = jahr ?? (vorhanden.includes(heuer) ? heuer : (jahre.find((x) => x < heuer) ?? heuer));

  return (
    <>
      <div className="mb-4 grid grid-cols-[7rem_minmax(0,1fr)] gap-3 sm:grid-cols-[8rem_20rem]">
        <Auswahlfeld label="Jahr" optionen={Object.fromEntries(jahre.map((x) => [String(x), String(x)]))} wert={String(j)} onWert={(v) => { setJahr(Number(v)); setAlle(false); }} />
        <Auswahlfeld label="Fahrzeug" leer="Alle Fahrzeuge" optionen={Object.fromEntries(autos.map((a) => [a.id, autoName(a)]))} wert={auto ?? null} onWert={onAuto} />
      </div>
      <Laden q={kosten} className="h-96">
        {(k) => (
          <Laden q={tankungen} className="h-96">
            {(t) => {
              const u = kostenUebersicht(k, t, j);
              const posten: Posten[] = [
                ...k.map((x): Posten => ({ id: x.id, datum: x.datum, cent: x.betragCent, art: x.kategorie, text: x.beschreibung, fahrzeugId: x.fahrzeugId, kosten: x })),
                ...t.map((x): Posten => ({ id: x.id, datum: x.datum, cent: x.betragCent, art: "kraftstoff", text: x.tankstelle || "Tankung", fahrzeugId: x.fahrzeugId, tankung: x })),
              ].filter((p) => +p.datum.slice(0, 4) === j).sort((a, b) => b.datum.localeCompare(a.datum));
              if (!posten.length) return <Leerzustand symbol={Wallet} titel={`Keine Kosten in ${j}`} text="Lege einen Posten an. Tankungen zählen von selbst mit." />;
              const hoechster = Math.max(...u.jeMonat, 1);
              const arten = (Object.entries(u.jeArt) as [Kostenart, number][]).sort((a, b) => b[1] - a[1]);
              const anteil = (cent: number) => (u.summe ? (cent / u.summe) * 100 : 0);
              return (
                <div className="grid gap-4 tabular-nums lg:grid-cols-[minmax(0,1fr)_22rem]">
                  <Karte>
                    <h2 className="text-klein font-medium text-text2">Summe {j}</h2>
                    <p className="text-anzeige">{euroText(u.summe)}</p>
                    {/* Schmal liegende Balken, ab sm stehende. Der Betrag steht immer am Balken. */}
                    <ul className="mt-5 flex flex-col gap-1.5 sm:h-56 sm:flex-row sm:gap-1">
                      {u.jeMonat.map((cent, i) => (
                        <li key={i} title={`${MONATE[i]}: ${euroText(cent)}`} className="flex min-w-0 items-center gap-2 sm:flex-1 sm:flex-col sm:justify-end sm:gap-1">
                          <span className="sr-only">{MONATE[i]}: {euroText(cent)}</span>
                          <span className="w-8 shrink-0 text-mini text-text2 sm:order-last sm:w-auto" aria-hidden="true">{MONATE[i]!.slice(0, 3)}</span>
                          <span className="flex h-3 min-w-0 flex-1 sm:h-auto sm:min-h-0 sm:w-full sm:flex-col sm:justify-end" aria-hidden="true">
                            <span className="h-full w-(--p) rounded-r-[4px] bg-akzent-kraeftig sm:h-(--p) sm:w-full sm:max-w-8 sm:self-center sm:rounded-t-[4px] sm:rounded-br-none" style={{ "--p": `${(cent / hoechster) * 100}%` } as CSSProperties} />
                          </span>
                          <span className="min-w-16 shrink-0 text-right text-mini font-medium whitespace-nowrap sm:order-first sm:min-w-0 sm:text-center" aria-hidden="true">
                            {cent ? `${zahlText(cent / 100)} €` : <span className="text-text2 sm:invisible">–</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Karte>
                  <Karte>
                    <h2 className="mb-3 text-abschnitt">Nach Art</h2>
                    <ul className="flex flex-col gap-3">
                      {arten.map(([art, cent]) => (
                        <li key={art}>
                          <p className="flex justify-between gap-3 text-klein">
                            <span>{TEXTE.kosten[art]} <span className="text-text2">{Math.round(anteil(cent))} %</span></span>
                            <span className="font-semibold">{euroText(cent)}</span>
                          </p>
                          <div className="mt-1 h-2 rounded-pille bg-flaeche2" aria-hidden="true">
                            <div className="h-full rounded-pille bg-akzent-kraeftig" style={{ width: `${anteil(cent)}%` }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </Karte>
                  <Karte className="py-3 lg:col-span-2">
                    <table className="w-full">
                      <caption className="pb-2 text-left text-abschnitt">Posten</caption>
                      <thead>
                        <tr className="text-left text-mini text-text2">
                          <th scope="col" className="hidden w-28 pb-1 font-medium sm:table-cell">Datum</th>
                          <th scope="col" className="pb-1 font-medium">Beschreibung</th>
                          <th scope="col" className="pb-1 text-right font-medium">Betrag</th>
                          <th scope="col"><span className="sr-only">Aktion</span></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-linie border-t border-linie">
                        {(alle ? posten : posten.slice(0, ZUERST)).map((p) => {
                          const a = autos.find((x) => x.id === p.fahrzeugId);
                          return (
                            <tr key={p.id}>
                              <td className="hidden py-2 text-klein text-text2 sm:table-cell">{datumText(p.datum)}</td>
                              <td className="py-2 pr-2">
                                <span className="block font-medium break-words">{p.text}</span>
                                <span className="block text-klein text-text2">
                                  <span className="sm:hidden">{datumText(p.datum)} · </span>
                                  {p.tankung ? <><Fuel className="mr-1 inline size-4 align-[-3px]" aria-hidden="true" />Aus dem Tankprotokoll</> : TEXTE.kosten[p.art]}
                                  {!auto && a && ` · ${autoName(a)}`}
                                </span>
                              </td>
                              <td className="py-2 text-right font-medium whitespace-nowrap">{euroText(p.cent)}</td>
                              <td className="w-11 py-2 text-right">
                                <Knopf art="still" symbol={Pencil} nurSymbol onClick={() => (p.tankung ? tank.oeffnen(p.tankung) : onAendern(p.kosten))}>{`${p.text} vom ${datumText(p.datum)} ändern`}</Knopf>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {posten.length > ZUERST && <Knopf art="neben" className="mt-2" onClick={() => setAlle(!alle)} aria-expanded={alle}>{alle ? "Weniger anzeigen" : `Alle anzeigen (${posten.length})`}</Knopf>}
                  </Karte>
                </div>
              );
            }}
          </Laden>
        )}
      </Laden>
      <TankungDialog offen={tank.offen} eintrag={tank.eintrag} fahrzeug={autos.find((a) => a.id === tank.eintrag?.fahrzeugId)} onFertig={tank.schliessen} />
    </>
  );
}
