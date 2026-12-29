"use client";

import { useId, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { kl } from "@/lib/klassen";

/** Zwei bis vier Möglichkeiten nebeneinander, z. B. Marke | Kennzeichen. */
export function Segment<W extends string>({ label, optionen, wert, onWert, className }: {
  label: string;
  optionen: Readonly<Record<W, string>>;
  wert: W;
  onWert: (wert: W) => void;
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={kl("flex flex-wrap rounded-karte bg-einsatz p-1", className)}>
      <legend className="sr-only">{label}</legend>
      {(Object.entries(optionen) as [W, string][]).map(([w, text]) => (
          <label key={w} className="flex min-h-11 flex-1 items-center justify-center rounded-pille px-[min(1rem,4vw)] text-klein font-medium whitespace-nowrap text-text2 transition-colors duration-150 hover:text-text has-checked:bg-text has-checked:text-hintergrund has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-text">
            <input type="radio" name={name} value={w} checked={w === wert} onChange={() => onWert(w)} className="sr-only" />
            {text}
          </label>
      ))}
    </fieldset>
  );
}

/** Kleine Pille. Mit `onClick` ein Filter (an/aus), ohne nur eine Angabe wie „57.300 km“. */
export function Chip({ symbol: S, aktiv, onClick, children }: { symbol?: LucideIcon; aktiv?: boolean; onClick?: () => void; children: ReactNode }) {
  const inhalt = <>{S && <S className="size-4 shrink-0" aria-hidden="true" />}<span className="min-w-0 wrap-anywhere">{children}</span></>;
  const klasse = "inline-flex max-w-full items-center gap-2 rounded-pille px-4 py-1.5 text-klein font-medium";
  if (!onClick) return <span className={kl(klasse, "min-h-9 bg-einsatz")}>{inhalt}</span>;
  return (
    <button type="button" aria-pressed={!!aktiv} onClick={onClick} className={kl(klasse, "min-h-11 transition-[background-color,scale] duration-150 active:scale-[0.97]", aktiv ? "bg-text text-hintergrund" : "bg-einsatz hover:bg-linie")}>
      {inhalt}
    </button>
  );
}
