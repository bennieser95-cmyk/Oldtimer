"use client";

import { CircleCheck, CircleGauge, Cog, Droplets, Fuel, Gauge, Pencil } from "lucide-react";
import { barText, datumText, druckAmpel, heuteIso, kmText, pruefpunkte, zahlText, type Fahrzeug } from "@oldtimer/shared";
import { useFahrzeugAendern } from "@oldtimer/shared/hooks";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { useDialog } from "@/components/eintraege/gemeinsam";
import { OelwechselDialog, TechnikDialog, type TechnikGruppe } from "@/components/eintraege/technik";
import { AmpelAnzeige } from "@/components/ui/anzeige";
import { Abschnittstitel, Datenliste, Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";

export function TechnikBereich({ fahrzeug: f }: { fahrzeug: Fahrzeug }) {
  const d = useDialog<TechnikGruppe>();
  const oelDialog = useDialog();
  const aendern = useFahrzeugAendern();
  const punkte = pruefpunkte(f);
  const [, alter, oel] = punkte;

  const stift = (gruppe: TechnikGruppe, text: string) => <Knopf art="neben" symbol={Pencil} nurSymbol onClick={() => d.oeffnen(gruppe)}>{text}</Knopf>;

  async function gemessen() {
    try {
      await aendern.mutateAsync({ id: f.id, druckGemessenAm: heuteIso() });
      hinweis("Messdatum auf heute gesetzt");
    } catch (e) {
      hinweis(fehlerText(e), "fehler");
    }
  }

  const liter = f.tankvolumenL != null && f.tankstandPct != null ? Math.round((f.tankvolumenL * f.tankstandPct) / 100) : null;
  const motorAlter = f.motorBaujahr != null ? new Date().getFullYear() - f.motorBaujahr : null;
  const intervall = [f.oelIntervallKm != null && kmText(f.oelIntervallKm), f.oelIntervallMonate != null && `${f.oelIntervallMonate} Monate`].filter(Boolean).join(" oder ");

  return (
    <>
      <section aria-label="Zustand">
        <Abschnittstitel symbol={CircleCheck}>Zustand</Abschnittstitel>
        <Karte className="py-1">
          <ul className="divide-y divide-linie">
            {punkte.map((p) => (
              <li key={p.schluessel} className="relative py-2.5 pr-12">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-x-3">
                    <span className="font-medium">{p.titel}</span>
                    <AmpelAnzeige ampel={p.ampel} />
                  </div>
                  <p className="text-klein text-text2">{p.hinweis}{p.schluessel === "hu" && f.huFaelligAm && ` (${datumText(f.huFaelligAm)})`}</p>
                </div>
                {p.schluessel === "hu" && <Knopf art="still" symbol={Pencil} nurSymbol onClick={() => d.oeffnen("hu")} className="absolute top-1/2 -right-2 -translate-y-1/2">HU-Termin bearbeiten</Knopf>}
              </li>
            ))}
          </ul>
        </Karte>
      </section>

      <section aria-label="Reifen">
        <Abschnittstitel symbol={Gauge} aktion={stift("reifen", "Reifen bearbeiten")}>Reifendruck</Abschnittstitel>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {([["Vorne", f.druckSollVorne, f.druckIstVorne], ["Hinten", f.druckSollHinten, f.druckIstHinten]] as const).map(([achse, soll, ist]) => (
            <Karte key={achse} className="max-sm:p-4">
              <span className="mb-4 grid size-11 place-items-center rounded-pille bg-flaeche2"><CircleGauge className="size-5" aria-hidden="true" /></span>
              <p className="text-klein text-text2">{achse}</p>
              <p className="text-titel whitespace-nowrap tabular-nums xl:text-anzeige">{ist == null ? "–" : barText(ist)}</p>
              <p className="mb-2 text-klein text-text2">Soll {soll == null ? "–" : barText(soll)}</p>
              <AmpelAnzeige ampel={druckAmpel(soll, ist)} />
            </Karte>
          ))}
        </div>
        <Karte className="mt-3 py-2 sm:mt-4">
          <Datenliste zeilen={[
            ["Gemessen am", f.druckGemessenAm && datumText(f.druckGemessenAm)],
            ["Reifengröße", f.reifenGroesse],
            ["Baujahr vorne", f.reifenBaujahrVorne],
            ["Baujahr hinten", f.reifenBaujahrHinten],
          ]} />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-linie py-3">
            <Knopf art="neben" symbol={Gauge} laedt={aendern.isPending} onClick={gemessen}>Druck gemessen</Knopf>
            <p className="flex flex-wrap items-center gap-x-2 text-klein text-text2">Alter: {alter!.hinweis}<AmpelAnzeige ampel={alter!.ampel} /></p>
          </div>
        </Karte>
      </section>

      <section aria-label="Motor und Öl">
        <Abschnittstitel symbol={Cog} aktion={stift("motor", "Motor bearbeiten")}>Motor</Abschnittstitel>
        <Karte className="py-2 tabular-nums">
          <Datenliste zeilen={[
            ["Motorcode", f.motorcode],
            ["Alter", motorAlter != null && `${motorAlter} ${motorAlter === 1 ? "Jahr" : "Jahre"} (Baujahr ${f.motorBaujahr})`],
            ["Laufleistung", f.motorKm != null && kmText(f.motorKm)],
            ["Überholt am", f.motorUeberholtAm && datumText(f.motorUeberholtAm)],
          ].map(([n, w]) => [n as string, w || null])} />
        </Karte>
        <Abschnittstitel symbol={Droplets} aktion={stift("oel", "Öl bearbeiten")} className="mt-6">Öl</Abschnittstitel>
        <Karte className="py-2 tabular-nums">
          <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-linie py-2.5">
            <span className="font-medium">Nächster Wechsel: {oel!.ampel === "unbekannt" ? "–" : oel!.hinweis}</span>
            <AmpelAnzeige ampel={oel!.ampel} />
          </div>
          <Datenliste zeilen={[
            ["Ölsorte", f.oelSorte],
            ["Letzter Wechsel", f.oelwechselAm && datumText(f.oelwechselAm)],
            ["Bei Kilometerstand", f.oelwechselKm != null ? kmText(f.oelwechselKm) : null],
            ["Intervall", intervall || null],
          ]} />
          <div className="border-t border-linie py-3">
            <Knopf art="neben" symbol={Droplets} onClick={() => oelDialog.oeffnen()}>Ölwechsel erledigt</Knopf>
          </div>
        </Karte>
      </section>

      <section aria-label="Tank">
        <Abschnittstitel symbol={Fuel} aktion={stift("tank", "Tank bearbeiten")}>Tank</Abschnittstitel>
        <Karte className="tabular-nums">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-titel">{f.tankstandPct == null ? "–" : `${f.tankstandPct} %`}</p>
            <p className="text-right text-klein text-text2">
              {liter != null ? `etwa ${zahlText(liter)} von ${zahlText(f.tankvolumenL!)} l` : f.tankvolumenL != null ? `Volumen ${zahlText(f.tankvolumenL)} l` : "Volumen fehlt"}
            </p>
          </div>
          <div
            className="schraffur mt-3 h-4 overflow-hidden rounded-pille"
            {...(f.tankstandPct == null ? { role: "img", "aria-label": "Tankstand: keine Angabe" } : { role: "meter", "aria-label": "Tankstand", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": f.tankstandPct })}
          >
            <div className="h-full rounded-pille bg-akzent-kraeftig" style={{ width: `${f.tankstandPct ?? 0}%` }} />
          </div>
        </Karte>
      </section>

      <TechnikDialog offen={d.offen} gruppe={d.eintrag} fahrzeug={f} onFertig={d.schliessen} />
      <OelwechselDialog offen={oelDialog.offen} fahrzeug={f} onFertig={oelDialog.schliessen} />
    </>
  );
}
