"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Trash2, X } from "lucide-react";
import { fehlerText } from "@oldtimer/shared/formular";
import { kl } from "@/lib/klassen";
import { Knopf } from "./knopf";

/**
 * Natives <dialog>: Esc schließt, der Fokus bleibt drin und kehrt danach zurück.
 * Ein Klick daneben schließt nicht, damit keine Eingaben verloren gehen.
 * Der Inhalt entsteht bei jedem Öffnen neu, Formulare starten also mit frischen Werten.
 */
export function Dialog({ offen, onSchliessen, titel, breit, children }: { offen: boolean; onSchliessen: () => void; titel: string; breit?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (offen && !d?.open) d?.showModal();
    if (!offen && d?.open) d.close();
  }, [offen]);
  return (
    // React reicht das close-Ereignis einer inneren Rückfrage nach außen weiter, deshalb der Vergleich.
    <dialog
      ref={ref} aria-labelledby={id} onClose={(e) => e.target === e.currentTarget && offen && onSchliessen()}
      className={kl("blatt fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-karte bg-flaeche p-5 [--einsatz:var(--flaeche2)] text-text sm:inset-0 sm:m-auto sm:h-fit sm:rounded-karte sm:p-6", breit ? "sm:max-w-3xl" : "sm:max-w-lg")}
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id={id} className="text-abschnitt">{titel}</h2>
        <Knopf art="neben" symbol={X} nurSymbol onClick={onSchliessen}>Schließen</Knopf>
      </div>
      {offen && children}
    </dialog>
  );
}

/** Rückfrage vor dem Löschen. `aktion` darf fehlschlagen, die Meldung erscheint dann hier. */
/** Mit `harmlos` ist es keine Löschfrage: Hauptknopf ohne Mülleimer. */
export function Bestaetigung({ offen, onSchliessen, titel, text, knopf = "Löschen", harmlos, aktion }: { offen: boolean; onSchliessen: () => void; titel: string; text: string; knopf?: string; harmlos?: boolean; aktion: () => Promise<unknown> }) {
  return (
    <Dialog {...{ offen, onSchliessen, titel }}>
      <Rueckfrage {...{ onSchliessen, text, knopf, harmlos, aktion }} />
    </Dialog>
  );
}

function Rueckfrage({ onSchliessen, text, knopf, harmlos, aktion }: { onSchliessen: () => void; text: string; knopf: string; harmlos?: boolean; aktion: () => Promise<unknown> }) {
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  async function los() {
    setLaedt(true);
    setFehler(null);
    try {
      await aktion();
      onSchliessen();
    } catch (e) {
      setFehler(fehlerText(e));
      setLaedt(false);
    }
  }
  return (
    <>
      <p className="text-text2">{text}</p>
      {fehler && <p role="alert" className="mt-3 text-klein text-faellig">{fehler}</p>}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Knopf art="neben" autoFocus onClick={onSchliessen}>Abbrechen</Knopf>
        <Knopf art={harmlos ? "haupt" : "gefahr"} symbol={harmlos ? undefined : Trash2} laedt={laedt} onClick={los}>{knopf}</Knopf>
      </div>
    </>
  );
}
