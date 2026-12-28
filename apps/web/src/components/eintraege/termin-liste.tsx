"use client";

import { Bell, CircleAlert, Pencil } from "lucide-react";
import { anstehend, datumText, MONATE, TEXTE, ueberfaellig, type Fahrzeug, type Termin } from "@oldtimer/shared";
import { useTerminAendern } from "@oldtimer/shared/hooks";
import { Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { autoName, Haken, useAbhaken } from "./gemeinsam";
import { vorher } from "./termin";

const monat = (iso: string) => `${MONATE[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;

/** Überfällige zuerst, dann nach Monat, Erledigtes eingeklappt. Mit `autos` steht das Fahrzeug an jeder Zeile. */
export function TerminListe({ termine, autos, onAendern }: { termine: Termin[]; autos?: Fahrzeug[]; onAendern: (t: Termin) => void }) {
  const aendern = useTerminAendern();
  const { liste, abhaken } = useAbhaken();
  const spaet = ueberfaellig(termine).reverse();
  const gruppen = new Map<string, Termin[]>();
  for (const t of anstehend(termine)) gruppen.set(monat(t.datum), [...(gruppen.get(monat(t.datum)) ?? []), t]);
  const erledigt = termine.filter((t) => t.erledigt).sort((a, b) => b.datum.localeCompare(a.datum));

  const zeilen = (eintraege: Termin[], zuSpaet?: boolean) => (
    <Karte className="@container py-1 pr-2 pl-2">
      <ul className="divide-y divide-linie">
        {eintraege.map((t) => {
          const auto = autos?.find((a) => a.id === t.fahrzeugId);
          return (
            <li key={t.id} className="flex items-start gap-1 py-2">
              <Haken an={t.erledigt} label={`${t.titel} ${t.erledigt ? "wieder öffnen" : "als erledigt markieren"}`}
                onClick={() => abhaken(() => aendern.mutateAsync({ id: t.id, erledigt: !t.erledigt }), t.erledigt ? "Wieder offen" : "Erledigt")} />
              <div className="flex min-w-0 flex-1 flex-col gap-x-3 pt-2.5 @md:flex-row">
                <p className={zuSpaet ? "shrink-0 text-klein font-semibold text-faellig tabular-nums @md:w-24 @md:pt-0.5" : "shrink-0 text-klein text-text2 tabular-nums @md:w-24 @md:pt-0.5"}>
                  {datumText(t.datum)}
                  {t.uhrzeit && <span className="ml-2 @md:ml-0 @md:block">{t.uhrzeit} Uhr</span>}
                </p>
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words">{t.titel}</p>
                  <p className="text-klein break-words text-text2">{[TEXTE.termin[t.art], auto && autoName(auto), t.ort].filter(Boolean).join(" · ")}</p>
                  {t.erinnerungTage != null && !t.erledigt && <p className="flex items-center gap-1.5 text-klein text-text2"><Bell className="size-4" aria-hidden="true" />Erinnerung: {t.erinnerungTage === 0 ? "am selben Tag" : vorher(t.erinnerungTage)}</p>}
                  {t.notiz && <p className="line-clamp-2 text-klein break-words text-text2">{t.notiz}</p>}
                </div>
              </div>
              <Knopf art="still" symbol={Pencil} nurSymbol onClick={() => onAendern(t)}>{`${t.titel} ändern`}</Knopf>
            </li>
          );
        })}
      </ul>
    </Karte>
  );

  return (
    <div ref={liste} className="flex flex-col gap-4">
      {spaet.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-1.5 text-klein font-semibold text-faellig"><CircleAlert className="size-[18px]" aria-hidden="true" />Überfällig</h3>
          {zeilen(spaet, true)}
        </div>
      )}
      {[...gruppen].map(([name, eintraege]) => (
        <div key={name}>
          <h3 className="mb-2 text-klein font-semibold text-text2">{name}</h3>
          {zeilen(eintraege)}
        </div>
      ))}
      {!spaet.length && !gruppen.size && <p className="text-text2">Nichts Offenes geplant.</p>}
      {erledigt.length > 0 && (
        <details>
          <summary className="flex min-h-11 items-center text-klein font-semibold">Erledigte Termine ({erledigt.length})</summary>
          {zeilen(erledigt)}
        </details>
      )}
    </div>
  );
}
