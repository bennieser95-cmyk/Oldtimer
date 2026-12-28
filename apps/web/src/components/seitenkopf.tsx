import type { ReactNode } from "react";

/** Erste Zeile jeder Seite: h1 links, Aktionen rechts. `vor` steht davor, z. B. der Zurück-Knopf. */
export function Seitenkopf({ titel, unter, vor, aktionen }: { titel: ReactNode; unter?: ReactNode; vor?: ReactNode; aktionen?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 items-center gap-3">
        {vor}
        <div className="min-w-0">
          <h1 className="text-titel break-words lg:text-anzeige">{titel}</h1>
          {unter && <p className="text-text2">{unter}</p>}
        </div>
      </div>
      {aktionen && <div className="flex flex-wrap gap-2">{aktionen}</div>}
    </header>
  );
}
