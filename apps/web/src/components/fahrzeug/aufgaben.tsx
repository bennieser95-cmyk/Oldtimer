"use client";

import { ListChecks, Pencil, Plus } from "lucide-react";
import { datumText, heuteIso, offeneAufgaben, TEXTE, type Aufgabe, type Fahrzeug } from "@oldtimer/shared";
import { useAufgabeAendern, useAufgaben } from "@oldtimer/shared/hooks";
import { AufgabeDialog } from "@/components/eintraege/aufgabe";
import { Haken, Laden, useAbhaken, useDialog } from "@/components/eintraege/gemeinsam";
import { Abschnittstitel, Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { useSperre } from "@/components/stufe";
import { kl } from "@/lib/klassen";

export function AufgabenBereich({ fahrzeug }: { fahrzeug: Fahrzeug }) {
  const q = useAufgaben(fahrzeug.id);
  const aendern = useAufgabeAendern();
  const d = useDialog<Aufgabe>();
  const sperre = useSperre();
  const { liste, abhaken } = useAbhaken();
  const heute = heuteIso();

  const zeile = (a: Aufgabe) => {
    const zuSpaet = !a.erledigtAm && !!a.faelligAm && a.faelligAm < heute;
    return (
      <li key={a.id} className="flex items-start gap-1 py-2">
        <Haken an={!!a.erledigtAm} label={`${a.titel} ${a.erledigtAm ? "wieder öffnen" : "als erledigt markieren"}`}
          onClick={() => abhaken(() => aendern.mutateAsync({ id: a.id, erledigtAm: a.erledigtAm ? null : heuteIso() }), a.erledigtAm ? "Wieder offen" : "Erledigt")} />
        <div className="min-w-0 flex-1 pt-2.5">
          <p className={kl("font-medium break-words", a.erledigtAm && "text-text2 line-through")}>{a.titel}</p>
          <p className="text-klein text-text2">
            {TEXTE.bereich[a.bereich]} · <span className={kl(a.prioritaet === "hoch" && !a.erledigtAm && "font-semibold text-text")}>Priorität {TEXTE.prioritaet[a.prioritaet].toLowerCase()}</span>
          </p>
          {a.erledigtAm
            ? <p className="text-klein text-text2">Erledigt am {datumText(a.erledigtAm)}</p>
            : a.faelligAm && <p className={zuSpaet ? "text-klein font-semibold text-faellig" : "text-klein text-text2"}>Fällig am {datumText(a.faelligAm)}{zuSpaet && ", überfällig"}</p>}
          {a.beschreibung && <p className="line-clamp-2 text-klein break-words text-text2">{a.beschreibung}</p>}
        </div>
        <Knopf art="still" symbol={Pencil} nurSymbol onClick={() => d.oeffnen(a)}>{`${a.titel} ändern`}</Knopf>
      </li>
    );
  };

  return (
    <section aria-label="Aufgaben">
      <Abschnittstitel symbol={ListChecks} aktion={<Knopf art="neben" symbol={Plus} nurSymbol onClick={() => sperre.neu(fahrzeug.id, d.oeffnen)}>Aufgabe anlegen</Knopf>}>Aufgaben</Abschnittstitel>
      <Laden q={q}>
        {(aufgaben) => {
          const offen = offeneAufgaben(aufgaben);
          const erledigt = aufgaben.filter((a) => a.erledigtAm).sort((a, b) => b.erledigtAm!.localeCompare(a.erledigtAm!));
          return (
            <div ref={liste}>
              <Karte className="px-2 py-1">
                {offen.length ? <ul className="divide-y divide-linie">{offen.map(zeile)}</ul> : <p className="px-3 py-4 text-text2">{erledigt.length ? "Alles erledigt." : "Noch keine Aufgaben."}</p>}
                {erledigt.length > 0 && (
                  <details className="border-t border-linie">
                    <summary className="flex min-h-11 items-center rounded-feld px-3 text-klein font-semibold">Erledigt ({erledigt.length})</summary>
                    <ul className="divide-y divide-linie">{erledigt.map(zeile)}</ul>
                  </details>
                )}
              </Karte>
            </div>
          );
        }}
      </Laden>
      {sperre.dialog}
      <AufgabeDialog offen={d.offen} eintrag={d.eintrag} fahrzeugId={fahrzeug.id} onFertig={d.schliessen} />
    </section>
  );
}
