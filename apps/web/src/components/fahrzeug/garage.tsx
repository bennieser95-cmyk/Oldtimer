"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CarFront, Plus, Search, SearchX } from "lucide-react";
import { useFahrzeuge } from "@oldtimer/shared/hooks";
import { Seitenkopf } from "@/components/seitenkopf";
import { Segment } from "@/components/ui/auswahl";
import { Textfeld } from "@/components/ui/feld";
import { Knopf } from "@/components/ui/knopf";
import { Fehlerzustand, Leerzustand, Skeleton } from "@/components/ui/zustand";
import { useSperre } from "@/components/stufe";
import { AnlegenDialog } from "./formular";
import { FahrzeugKarte } from "./karte";
import { passt, sortiert, type Sortierung } from "@oldtimer/shared";

const RASTER = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

export function Garage() {
  const q = useFahrzeuge();
  const router = useRouter();
  const [suche, setSuche] = useState("");
  const [nach, setNach] = useState<Sortierung>("marke");
  const [anlegen, setAnlegen] = useState(false);
  const sperre = useSperre();
  const neu = <Knopf symbol={Plus} onClick={() => sperre.fahrzeugNeu(() => setAnlegen(true))}>Fahrzeug anlegen</Knopf>;

  function inhalt() {
    if (q.isPending)
      return <div className={RASTER} aria-busy="true" aria-label="Garage wird geladen">{[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-[16/10]" />)}</div>;
    if (q.isError && !q.data) return <Fehlerzustand fehler={q.error} erneut={q.refetch} />;
    if (!q.data.length)
      return <Leerzustand symbol={CarFront} titel="Deine Garage ist leer" text="Leg dein erstes Fahrzeug an. Fotos kannst du gleich mitgeben." aktion={neu} />;
    const treffer = sortiert(q.data.filter((f) => passt(f, suche)), nach);
    return (
      <>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <Textfeld label="Suchen" type="search" symbol={Search} wert={suche} onWert={setSuche} placeholder="Marke, Modell oder Kennzeichen" className="sm:w-96" />
          <Segment label="Sortieren nach" optionen={{ marke: "Marke", kennzeichen: "Kennzeichen" }} wert={nach} onWert={setNach} />
        </div>
        <p role="status" className="sr-only">{treffer.length} von {q.data.length} Fahrzeugen</p>
        {treffer.length ? (
          <ul className={RASTER}>{treffer.map((f, i) => <li key={f.id} className="min-w-0"><FahrzeugKarte fahrzeug={f} sofort={i < 3} /></li>)}</ul>
        ) : (
          <Leerzustand symbol={SearchX} titel="Nichts gefunden" text={`Kein Fahrzeug passt zu „${suche.trim()}“.`} aktion={<Knopf art="neben" onClick={() => setSuche("")}>Suche leeren</Knopf>} />
        )}
      </>
    );
  }

  return (
    <>
      <Seitenkopf titel="Garage" aktionen={q.data?.length ? neu : undefined} />
      {inhalt()}
      {sperre.dialog}
      <AnlegenDialog offen={anlegen} onSchliessen={() => setAnlegen(false)} onAngelegt={(f) => router.push(`/garage/${f.id}`)} />
    </>
  );
}
