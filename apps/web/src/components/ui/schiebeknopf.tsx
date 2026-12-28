"use client";

import { useRef, useState, type PointerEvent } from "react";
import { ChevronRight, LoaderCircle, type LucideIcon } from "lucide-react";
import { kl } from "@/lib/klassen";

const KREIS = 44, INNEN = 6;

/**
 * Schwarze Pille: Der grüne Kreis wird nach rechts geschoben und füllt sie dabei.
 * Ist der Absendeknopf des Formulars: Eingabetaste, Passwortmanager und Vorleseprogramme lösen ihn ohne Schieben aus.
 */
export function SchiebeKnopf({ label, symbol: S, laedt, fertig, children, className }: { label: string; symbol: LucideIcon; laedt: boolean; fertig: boolean; children: string; className?: string }) {
  const start = useRef(0);
  const [zug, setZug] = useState<number | null>(null); // 0 bis 1, null: wird nicht gezogen
  const Zeichen = laedt ? LoaderCircle : S;
  const p = zug ?? (laedt || fertig ? 1 : 0);
  const tempo = zug === null && "duration-180 ease-ruhig";

  const anteil = (e: PointerEvent<HTMLButtonElement>) =>
    Math.min(1, Math.max(0, (e.clientX - start.current) / (e.currentTarget.clientWidth - 2 * INNEN - KREIS)));

  const zeile = (
    <>
      <span className="flex-1 text-center">{children}</span>
      <span className="flex -space-x-2.5 pr-3.5" aria-hidden="true">
        <ChevronRight className="size-5 opacity-30" /><ChevronRight className="size-5 opacity-60" /><ChevronRight className="size-5" />
      </span>
    </>
  );

  return (
    <button
      type="submit" aria-label={label} aria-busy={laedt || undefined} disabled={laedt || fertig}
      className={kl("relative h-14 cursor-grab touch-pan-y rounded-pille bg-leiste text-klein font-semibold whitespace-nowrap text-auf-leiste select-none active:cursor-grabbing disabled:cursor-default min-[375px]:text-base", className)}
      onPointerDown={(e) => {
        if (e.button) return;
        start.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
        setZug(0);
      }}
      onPointerMove={(e) => { if (zug !== null) setZug(anteil(e)); }}
      onPointerUp={(e) => {
        if (zug === null) return;
        setZug(null);
        if (anteil(e) >= 0.9) e.currentTarget.form?.requestSubmit();
      }}
      onPointerCancel={() => setZug(null)}
      // Ein bloßer Klick (detail ab 1) meldet nicht an, die Tastatur (detail 0) schon.
      onClick={(e) => { if (e.detail) e.preventDefault(); }}
    >
      <span className="absolute inset-1.5 flex items-center pl-11">{zeile}</span>
      {/* Dieselbe Zeile in dunkler Schrift, sichtbar nur, soweit das Grün reicht. */}
      <span
        aria-hidden="true" className={kl("absolute inset-1.5 flex items-center bg-akzent pl-11 text-auf-akzent", tempo && `transition-[clip-path] ${tempo}`)}
        style={{ clipPath: `inset(0 calc((100% - ${KREIS}px) * ${1 - p}) 0 0 round ${KREIS / 2}px)` }}
      >
        {zeile}
      </span>
      <span aria-hidden="true" className={kl("absolute inset-y-1.5 left-1.5 right-[50px]", tempo && `transition-[translate] ${tempo}`)} style={{ translate: `${p * 100}%` }}>
        <span className="grid size-11 place-items-center rounded-pille bg-akzent text-auf-akzent"><Zeichen className={kl("size-5", laedt && "animate-spin")} /></span>
      </span>
    </button>
  );
}
