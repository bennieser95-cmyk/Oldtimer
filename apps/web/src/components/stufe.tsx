"use client";

import { fahrzeugMoeglich, FREIE_FAHRZEUGE, gesperrteFahrzeuge } from "@oldtimer/shared";
import { useFahrzeuge, useStufe } from "@oldtimer/shared/hooks";
import { useDialog } from "@/components/eintraege/gemeinsam";
import { Dialog } from "@/components/ui/dialog";
import { Knopf, KnopfLink } from "@/components/ui/knopf";

const TEXT = {
  fahrzeug: {
    titel: "Kein Platz für ein weiteres Fahrzeug",
    text: `In der Stufe Kostenlos hast du Platz für ${FREIE_FAHRZEUGE} Fahrzeug. Ansehen, ändern, löschen und exportieren geht weiter.`,
  },
  eintrag: {
    titel: "Neues ist hier gesperrt",
    text: "In der Stufe Kostenlos ist nur dein zuerst angelegtes Fahrzeug frei. Bei den anderen gibt es keine neuen Einträge, Fotos und Dokumente. Ansehen, ändern, löschen und exportieren geht weiter.",
  },
};

/** Grenze der Stufe. Solange sie lädt oder nicht geladen werden kann, ist nichts gesperrt: Der Server prüft. */
export function useSperre() {
  const stufe = useStufe().data, autos = useFahrzeuge().data;
  const d = useDialog<keyof typeof TEXT>();
  const gesperrt = stufe && autos ? gesperrteFahrzeuge(autos, stufe.art) : new Set<string>();
  const t = TEXT[d.eintrag ?? "eintrag"];
  return {
    gesperrt,
    /** Für neue Einträge, Fotos und Dokumente. */
    neu: (fahrzeugId: string | null | undefined, tun: () => void) => (fahrzeugId && gesperrt.has(fahrzeugId) ? d.oeffnen("eintrag") : tun()),
    fahrzeugNeu: (tun: () => void) => (stufe && autos && !fahrzeugMoeglich(autos.length, stufe.art) ? d.oeffnen("fahrzeug") : tun()),
    dialog: (
      <Dialog offen={d.offen} onSchliessen={d.schliessen} titel={t.titel}>
        <p className="text-text2">{t.text}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Knopf art="neben" autoFocus onClick={d.schliessen}>Schließen</Knopf>
          <KnopfLink href="/konto#stufen" onClick={d.schliessen}>Stufen ansehen</KnopfLink>
        </div>
      </Dialog>
    ),
  };
}
