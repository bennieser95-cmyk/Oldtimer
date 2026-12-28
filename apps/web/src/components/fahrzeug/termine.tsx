"use client";

import { CalendarDays, Plus } from "lucide-react";
import type { Fahrzeug, Termin } from "@oldtimer/shared";
import { useTermine } from "@oldtimer/shared/hooks";
import { Laden, useDialog } from "@/components/eintraege/gemeinsam";
import { TerminDialog } from "@/components/eintraege/termin";
import { TerminListe } from "@/components/eintraege/termin-liste";
import { Abschnittstitel, Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { useSperre } from "@/components/stufe";

export function TermineBereich({ fahrzeug }: { fahrzeug: Fahrzeug }) {
  const q = useTermine(fahrzeug.id);
  const d = useDialog<Termin>();
  const sperre = useSperre();
  return (
    <section aria-label="Termine">
      <Abschnittstitel symbol={CalendarDays} aktion={<Knopf art="neben" symbol={Plus} nurSymbol onClick={() => sperre.neu(fahrzeug.id, d.oeffnen)}>Termin anlegen</Knopf>}>Termine</Abschnittstitel>
      <Laden q={q}>
        {(termine) => termine.length ? <TerminListe termine={termine} onAendern={d.oeffnen} /> : <Karte><p className="text-text2">Noch keine Termine.</p></Karte>}
      </Laden>
      {sperre.dialog}
      <TerminDialog offen={d.offen} eintrag={d.eintrag} autos={[fahrzeug]} fahrzeugId={fahrzeug.id} onFertig={d.schliessen} />
    </section>
  );
}
