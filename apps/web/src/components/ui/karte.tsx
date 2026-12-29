import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { kl } from "@/lib/klassen";

/** Weiße runde Fläche. Karten nie ineinander legen. */
export function Karte({ className, ...rest }: ComponentProps<"section">) {
  return <section className={kl("rounded-karte bg-flaeche p-[min(1.25rem,6.25vw)] [--einsatz:var(--flaeche2)]", className)} {...rest} />;
}

/** Überschrift eines Abschnitts mit Symbol links und Aktion rechts. */
export function Abschnittstitel({ symbol: S, aktion, children, className }: { symbol?: LucideIcon; aktion?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={kl("mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2", className)}>
      <h2 className="flex min-w-0 items-center gap-2 text-abschnitt">
        {S && <S className="size-5 shrink-0" aria-hidden="true" />}
        <span className="min-w-0 wrap-break-word hyphens-auto">{children}</span>
      </h2>
      {aktion}
    </div>
  );
}

/** Kachel mit Symbol im Kreis, großem Wert und kleiner Bezeichnung. */
export function Wertkarte({ symbol: S, wert, einheit, titel, className }: { symbol: LucideIcon; wert: ReactNode; einheit?: string; titel: string; className?: string }) {
  return (
    <Karte className={kl("flex flex-col justify-between gap-6", className)}>
      <span className="grid size-11 place-items-center rounded-pille bg-flaeche2"><S className="size-5" aria-hidden="true" /></span>
      <div>
        <p className="text-titel">{wert}{einheit && <span className="ml-1 text-klein tracking-normal text-text2">{einheit}</span>}</p>
        <p className="text-klein text-text2">{titel}</p>
      </div>
    </Karte>
  );
}

/** Zeilen wie im Datenblatt: Bezeichnung links, Wert rechts. Leere Werte erscheinen als „Keine Angabe“. */
export function Datenliste({ zeilen }: { zeilen: [name: string, wert: ReactNode][] }) {
  return (
    <dl className="divide-y divide-linie">
      {zeilen.map(([name, wert]) => (
        <div key={name} className="flex flex-wrap items-baseline justify-between gap-x-6 py-2.5">
          <dt className="max-w-full text-text2">{name}</dt>
          <dd className={kl("min-w-0 flex-1 basis-24 text-right wrap-anywhere", wert == null || wert === "" ? "text-text2" : "font-medium")}>{wert == null || wert === "" ? "Keine Angabe" : wert}</dd>
        </div>
      ))}
    </dl>
  );
}
