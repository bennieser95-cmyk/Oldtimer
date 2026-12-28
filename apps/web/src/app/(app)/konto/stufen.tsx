"use client";

import { useState, type ReactNode } from "react";
import { Check, FlaskConical } from "lucide-react";
import { datumText, euroText, FREIE_FAHRZEUGE, heuteIso, PREISE, TEST_TAGE, type Stufe, type Stufenaktion, type Stufenart } from "@oldtimer/shared";
import { useStufe, useStufeAendern } from "@oldtimer/shared/hooks";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Bestaetigung } from "@/components/ui/dialog";
import { Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Fehlerzustand, Skeleton } from "@/components/ui/zustand";

const NAMEN: Record<Stufenart, string> = { kostenlos: "Kostenlos", test: "Test", abo: "Jahresabo", einmal: "Einmalkauf" };

const RUECKFRAGE = {
  testen: {
    titel: `${TEST_TAGE} Tage testen?`,
    text: "Der Test endet von selbst, ohne Zahlung. Er geht nur einmal je Konto.",
    knopf: "Test starten",
    danach: "Dein Test läuft.",
  },
  abo: {
    titel: "Jahresabo kaufen?",
    text: `Jahresabo für ${euroText(PREISE.aboCent)} im Jahr. Testbetrieb: Es wird nichts abgebucht.`,
    knopf: "Jahresabo kaufen",
    danach: "Jahresabo ist aktiv. Es wurde nichts abgebucht.",
  },
  einmal: {
    titel: "Einmalkauf?",
    text: `Einmalkauf für ${euroText(PREISE.einmalCent)}. Testbetrieb: Es wird nichts abgebucht.`,
    knopf: "Einmalig kaufen",
    danach: "Einmalkauf ist aktiv. Es wurde nichts abgebucht.",
  },
};

const am = (zeit: string) => datumText(heuteIso(new Date(zeit)));

export function Stufen() {
  const q = useStufe();
  return (
    <div id="stufen" className="scroll-mt-24">
      {q.data ? <Inhalt stufe={q.data} /> : q.isError ? <Fehlerzustand fehler={q.error} erneut={q.refetch} /> : <Skeleton className="h-64" />}
    </div>
  );
}

function Spalte({ name, preis, zusatz, fahrzeuge, aktuell, children }: { name: string; preis: string; zusatz: string; fahrzeuge: string; aktuell: boolean; children?: ReactNode }) {
  return (
    <li className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 md:px-5 md:py-0 md:first:pl-0 md:last:pr-0">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{name}</h3>
        {aktuell && <span className="inline-flex items-center gap-1.5 rounded-pille bg-flaeche2 px-3 py-1 text-klein font-medium"><Check className="size-4" aria-hidden="true" />Aktuell</span>}
      </div>
      <p><span className="text-titel">{preis}</span> <span className="text-klein text-text2">{zusatz}</span></p>
      <p className="text-klein">{fahrzeuge}</p>
      {children && <div className="mt-auto flex flex-col gap-2 pt-3">{children}</div>}
    </li>
  );
}

function Inhalt({ stufe: s }: { stufe: Stufe }) {
  const aendern = useStufeAendern();
  const [frage, setFrage] = useState<{ offen: boolean; aktion: keyof typeof RUECKFRAGE }>({ offen: false, aktion: "abo" });
  const fragen = (aktion: keyof typeof RUECKFRAGE) => setFrage({ offen: true, aktion });
  const r = RUECKFRAGE[frage.aktion];
  const tun = (aktion: Stufenaktion) => aendern.mutateAsync(aktion);
  const zuruecksetzen = () => tun("zuruecksetzen").then(() => hinweis("Zurück auf Kostenlos"), (e) => hinweis(fehlerText(e), "fehler"));

  return (
    <Karte>
      <h2 className="text-abschnitt">Deine Stufe: {NAMEN[s.art]}</h2>
      {s.art === "test" && s.bis && <p className="mt-1">Dein Test läuft bis {am(s.bis)}. Er endet von selbst, ohne Zahlung. Danach gilt wieder Kostenlos.</p>}
      {s.art === "abo" && s.bis && <p className="mt-1">Dein Jahresabo läuft bis {am(s.bis)}.</p>}
      <p className="mt-1 text-text2">In jeder Stufe gibt es alle Funktionen. Der Unterschied ist die Zahl der Fahrzeuge.</p>
      {s.simuliert
        ? <p className="mt-4 flex items-center gap-2.5 rounded-feld bg-flaeche2 px-4 py-3 font-semibold"><FlaskConical className="size-5 shrink-0" aria-hidden="true" />Testbetrieb: Es wird nichts abgebucht.</p>
        : <p className="mt-4 rounded-feld bg-flaeche2 px-4 py-3 font-semibold">Käufe sind noch nicht möglich.</p>}

      <ul className="mt-5 grid divide-y divide-linie md:grid-cols-3 md:divide-x md:divide-y-0">
        <Spalte name="Kostenlos" preis={euroText(0)} zusatz="dauerhaft" fahrzeuge={`${FREIE_FAHRZEUGE} Fahrzeug`} aktuell={s.art === "kostenlos"} />
        <Spalte name="Jahresabo" preis={euroText(PREISE.aboCent)} zusatz="im Jahr" fahrzeuge="Unbegrenzt viele Fahrzeuge" aktuell={s.art === "abo" || s.art === "test"}>
          {s.simuliert && s.art !== "abo" && s.art !== "einmal" && (
            <>
              {s.testMoeglich && s.art === "kostenlos" && <Knopf onClick={() => fragen("testen")}>{`${TEST_TAGE} Tage kostenlos testen`}</Knopf>}
              <Knopf art="neben" onClick={() => fragen("abo")}>Jahresabo kaufen</Knopf>
              {s.testMoeglich && s.art === "kostenlos" && <p className="text-klein text-text2">Der Test endet von selbst, ohne Zahlung.</p>}
            </>
          )}
        </Spalte>
        <Spalte name="Einmalkauf" preis={euroText(PREISE.einmalCent)} zusatz="einmalig" fahrzeuge="Unbegrenzt viele Fahrzeuge" aktuell={s.art === "einmal"}>
          {s.simuliert && s.art !== "einmal" && <Knopf art="neben" onClick={() => fragen("einmal")}>Einmalig kaufen</Knopf>}
        </Spalte>
      </ul>

      {s.simuliert && (s.art !== "kostenlos" || !s.testMoeglich) && (
        <Knopf art="still" className="mt-4 -ml-4 !font-medium text-text2" laedt={aendern.isPending && aendern.variables === "zuruecksetzen"} onClick={zuruecksetzen}>Zurücksetzen (nur Testbetrieb)</Knopf>
      )}

      <Bestaetigung
        harmlos offen={frage.offen} onSchliessen={() => setFrage((a) => ({ ...a, offen: false }))} titel={r.titel} text={r.text} knopf={r.knopf}
        aktion={async () => { await tun(frage.aktion); hinweis(r.danach); }}
      />
    </Karte>
  );
}
