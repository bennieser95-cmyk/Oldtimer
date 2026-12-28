"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Trash2 } from "lucide-react";
import type { Fahrzeug } from "@oldtimer/shared";
import type { useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Bestaetigung } from "@/components/ui/dialog";
import { Auswahlfeld } from "@/components/ui/feld";
import { Knopf } from "@/components/ui/knopf";
import { Fehlerzustand, Skeleton } from "@/components/ui/zustand";
import { kl } from "@/lib/klassen";

export const autoName = (f: Fahrzeug) => `${f.marke} ${f.modell}`;

/** Zustand eines Dialogs. `eintrag` bleibt beim Schließen stehen, damit beim Ausblenden nichts springt. */
export function useDialog<T = never>() {
  const [s, setS] = useState<{ offen: boolean; eintrag?: T }>({ offen: false });
  return {
    offen: s.offen,
    eintrag: s.eintrag,
    oeffnen: (eintrag?: T) => setS({ offen: true, eintrag }),
    schliessen: () => setS((a) => ({ ...a, offen: false })),
  };
}

type Abfrage<T> = { data: T | undefined; isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown };

/** Lade- und Fehlerzustand einer Abfrage. */
export function Laden<T>({ q, className = "h-40", children }: { q: Abfrage<T>; className?: string; children: (daten: T) => ReactNode }) {
  if (q.data !== undefined) return children(q.data);
  if (q.isError) return <Fehlerzustand fehler={q.error} erneut={q.refetch} />;
  return <Skeleton className={className} />;
}

export function Fahrzeugwahl({ autos, wert, onWert, fehler }: { autos: Fahrzeug[]; wert: string | null; onWert: (id: string | null) => void; fehler?: string }) {
  return <Auswahlfeld label="Fahrzeug" required optionen={Object.fromEntries(autos.map((a) => [a.id, autoName(a)]))} wert={wert} onWert={onWert} fehler={fehler} />;
}

/** Runder Haken zum Abhaken und Zurücknehmen. */
export function Haken({ an, label, onClick }: { an: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={an} aria-label={label} title={label} onClick={onClick} className="group/haken grid size-11 shrink-0 place-items-center rounded-pille">
      <span className={kl("grid size-6 place-items-center rounded-pille border-2 transition-colors duration-150", an ? "border-text bg-text text-hintergrund" : "border-text2 group-hover/haken:border-text group-hover/haken:bg-flaeche2")}>
        {an && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
      </span>
    </button>
  );
}

/** Nach dem Abhaken verschwindet die Zeile. Der Fokus geht dann an den nächsten Haken, nicht verloren. */
export function useAbhaken() {
  const liste = useRef<HTMLDivElement>(null);
  async function abhaken(tun: () => Promise<unknown>, meldung: string) {
    const haken = () => [...(liste.current?.querySelectorAll<HTMLElement>('[role="checkbox"], summary') ?? [])];
    const stelle = haken().indexOf(document.activeElement as HTMLElement);
    try {
      await tun();
      hinweis(meldung);
    } catch {
      return hinweis("Das hat nicht geklappt. Bitte noch einmal versuchen.", "fehler");
    }
    if (stelle >= 0) requestAnimationFrame(() => {
      if (document.activeElement !== document.body) return; // schon woanders weitergemacht
      const da = haken().filter((h) => h.checkVisibility());
      da[Math.min(stelle, da.length - 1)]?.focus();
    });
  }
  return { liste, abhaken };
}

/** Formular im Dialog: Meldung, Knöpfe unten und auf Wunsch Löschen mit Rückfrage. */
export function Formular({ f, knopf = "Speichern", onFertig, loeschen, children }: {
  f: ReturnType<typeof useFormular>;
  knopf?: string;
  onFertig: () => void;
  loeschen?: { titel: string; text: string; aktion: () => Promise<unknown> };
  children: ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [fragen, setFragen] = useState(false);
  useEffect(() => {
    form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [f.felder]);
  return (
    <>
      <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); void f.senden(); }}>
        <div className="grid gap-4 sm:grid-cols-2">{children}</div>
        <div className="sticky -bottom-5 -mx-5 mt-4 bg-flaeche px-5 pt-3 pb-5 sm:-bottom-6 sm:-mx-6 sm:px-6 sm:pb-6">
          {f.meldung && <p role="alert" className="mb-3 text-klein text-faellig">{f.meldung}</p>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {loeschen && <Knopf art="still" symbol={Trash2} onClick={() => setFragen(true)} className="sm:mr-auto">Löschen</Knopf>}
            <Knopf art="neben" onClick={onFertig}>Abbrechen</Knopf>
            <Knopf type="submit" laedt={f.laedt}>{knopf}</Knopf>
          </div>
        </div>
      </form>
      {loeschen && (
        <Bestaetigung
          offen={fragen} onSchliessen={() => setFragen(false)} titel={loeschen.titel} text={loeschen.text}
          aktion={async () => { await loeschen.aktion(); hinweis("Gelöscht"); onFertig(); }}
        />
      )}
    </>
  );
}
