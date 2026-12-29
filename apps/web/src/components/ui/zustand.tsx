"use client";

import type { ReactNode } from "react";
import { CloudOff, RotateCw, type LucideIcon } from "lucide-react";
import { fehlerText } from "@oldtimer/shared/formular";
import { kl } from "@/lib/klassen";
import { Knopf } from "./knopf";

/** Platzhalter in der Form des späteren Inhalts. Größe und Rundung kommen über className. */
export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden="true" className={kl("animate-pulse rounded-karte bg-linie", className)} />;

function Zustand({ symbol: S, titel, text, children, className, rolle }: { symbol: LucideIcon; titel: string; text: string; children?: ReactNode; className?: string; rolle?: "alert" }) {
  return (
    <div role={rolle} className={kl("flex flex-col items-center rounded-karte bg-flaeche px-[min(1.5rem,6.25vw)] [--einsatz:var(--flaeche2)] py-12 text-center", className)}>
      <span className="mb-4 grid size-14 place-items-center rounded-pille bg-flaeche2"><S className="size-6" aria-hidden="true" /></span>
      <h2 className="max-w-full wrap-break-word hyphens-auto text-abschnitt">{titel}</h2>
      <p className="mt-1 max-w-[44ch] text-pretty text-text2">{text}</p>
      {children && <div className="mt-5 max-w-full">{children}</div>}
    </div>
  );
}

export const Leerzustand = ({ aktion, ...rest }: { symbol: LucideIcon; titel: string; text: string; aktion?: ReactNode; className?: string }) => <Zustand {...rest}>{aktion}</Zustand>;

export const Fehlerzustand = ({ fehler, erneut, className }: { fehler: unknown; erneut: () => unknown; className?: string }) => (
  <Zustand symbol={CloudOff} titel="Das konnte nicht geladen werden" text={fehlerText(fehler)} className={className} rolle="alert">
    <Knopf symbol={RotateCw} onClick={() => erneut()}>Erneut versuchen</Knopf>
  </Zustand>
);
