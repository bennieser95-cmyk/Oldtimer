"use client";

import { CalendarDays, CarFront, Plus } from "lucide-react";
import type { Termin } from "@oldtimer/shared";
import { useFahrzeuge, useTermine } from "@oldtimer/shared/hooks";
import { Laden, useDialog } from "@/components/eintraege/gemeinsam";
import { TerminDialog } from "@/components/eintraege/termin";
import { TerminListe } from "@/components/eintraege/termin-liste";
import { Seitenkopf } from "@/components/seitenkopf";
import { Knopf, KnopfLink } from "@/components/ui/knopf";
import { Leerzustand } from "@/components/ui/zustand";
import { useSperre } from "@/components/stufe";

export function Termine() {
  const autos = useFahrzeuge();
  const q = useTermine();
  const d = useDialog<Termin>();
  const { gesperrt } = useSperre();
  const neu = <Knopf symbol={Plus} onClick={() => d.oeffnen()}>Termin anlegen</Knopf>;
  return (
    <div>
      <Seitenkopf titel="Termine" aktionen={autos.data?.length && q.data?.length ? neu : undefined} />
      <Laden q={autos} className="h-64">
        {(fahrzeuge) => !fahrzeuge.length ? (
          <Leerzustand symbol={CarFront} titel="Noch kein Fahrzeug" text="Termine gehören zu einem Fahrzeug. Lege zuerst eines an." aktion={<KnopfLink href="/garage">Zur Garage</KnopfLink>} />
        ) : (
          <Laden q={q} className="h-64">
            {(termine) => termine.length
              ? <TerminListe termine={termine} autos={fahrzeuge} onAendern={d.oeffnen} />
              : <Leerzustand symbol={CalendarDays} titel="Noch keine Termine" text="Trage HU, Service oder das nächste Treffen ein." aktion={neu} />}
          </Laden>
        )}
      </Laden>
      <TerminDialog offen={d.offen} eintrag={d.eintrag} autos={(autos.data ?? []).filter((a) => !gesperrt.has(a.id))} onFertig={d.schliessen} />
    </div>
  );
}
