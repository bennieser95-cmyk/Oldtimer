import type { ReactNode } from "react";
import type { Fahrzeug } from "@oldtimer/shared";
import { useFahrzeug } from "@oldtimer/shared/hooks";
import { Bildschirm, Kopf } from "@/components/bildschirm";
import { Fehlerzustand, Skeleton } from "@/components/ui/zustand";

/** Laden und Fehler für die Seiten zu einem Fahrzeug. */
export function MitFahrzeug({ id, titel, children }: { id: string; titel: string; children: (f: Fahrzeug, neuLaden: () => Promise<unknown>) => ReactNode }) {
  const q = useFahrzeug(id);
  if (q.data) return children(q.data, q.refetch);
  return (
    <Bildschirm>
      <Kopf titel={titel} zurueck />
      {q.isError ? <Fehlerzustand fehler={q.error} erneut={q.refetch} /> : <><Skeleton style={{ aspectRatio: 16 / 11 }} /><Skeleton style={{ height: 180 }} /></>}
    </Bildschirm>
  );
}
