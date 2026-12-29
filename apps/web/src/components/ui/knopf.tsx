import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ChevronRight, LoaderCircle, type LucideIcon } from "lucide-react";
import { kl } from "@/lib/klassen";

export type KnopfArt = "haupt" | "neben" | "still" | "gefahr" | "pille";

const BASIS =
  "inline-flex min-h-11 max-w-full shrink-0 items-center justify-center gap-2 rounded-pille text-center text-klein font-semibold " +
  "transition-[background-color,opacity,scale] duration-150 not-disabled:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50";

const ARTEN: Record<KnopfArt, string> = {
  haupt: "bg-text px-5 py-1.5 text-hintergrund hover:bg-text/85",
  neben: "bg-einsatz px-5 py-1.5 text-text hover:bg-linie",
  still: "px-4 py-1.5 text-text hover:bg-flaeche2",
  gefahr: "bg-faellig px-5 py-1.5 text-flaeche hover:bg-faellig/85",
  pille: "min-h-14 bg-leiste p-1.5 pr-5 text-base text-auf-leiste hover:bg-leiste/90",
};

type Gemeinsam = {
  art?: KnopfArt;
  symbol?: LucideIcon;
  /** Zeigt nur das Symbol. `children` wird dann zur Beschriftung für Vorleseprogramme und als Kurzinfo. */
  nurSymbol?: boolean;
  laedt?: boolean;
  children: ReactNode;
};

const klasse = (art: KnopfArt, nurSymbol?: boolean, className?: string) => kl(BASIS, ARTEN[art], nurSymbol && "size-11 !px-0", className);

function Inhalt({ art = "haupt", symbol: S, nurSymbol, laedt, children }: Gemeinsam) {
  const Zeichen = laedt ? LoaderCircle : S;
  if (art === "pille")
    return (
      <>
        <span className="grid size-11 place-items-center rounded-pille bg-akzent text-auf-akzent">
          {Zeichen && <Zeichen className={kl("size-5", laedt && "animate-spin")} aria-hidden="true" />}
        </span>
        <span className="min-w-0 flex-1 px-2 text-center">{children}</span>
        <span className="flex -space-x-2.5 @max-[15rem]:hidden" aria-hidden="true">
          <ChevronRight className="size-5 opacity-30" /><ChevronRight className="size-5 opacity-60" /><ChevronRight className="size-5" />
        </span>
      </>
    );
  return (
    <>
      {Zeichen && <Zeichen className={kl("size-[18px] shrink-0", laedt && "animate-spin")} aria-hidden="true" />}
      {nurSymbol ? <span className="sr-only">{children}</span> : children}
    </>
  );
}

const kurzinfo = (p: Gemeinsam) => (p.nurSymbol && typeof p.children === "string" ? p.children : undefined);

export function Knopf({ art = "haupt", symbol, nurSymbol, laedt, className, children, type = "button", disabled, ...rest }: Gemeinsam & ComponentProps<"button">) {
  const inhalt = { art, symbol, nurSymbol, laedt, children };
  return (
    <button type={type} disabled={disabled || laedt} aria-busy={laedt || undefined} title={kurzinfo(inhalt)} className={klasse(art, nurSymbol, className)} {...rest}>
      <Inhalt {...inhalt} />
    </button>
  );
}

/** Sieht aus wie ein Knopf, führt aber auf eine andere Seite. */
export function KnopfLink({ art = "haupt", symbol, nurSymbol, className, children, ...rest }: Omit<Gemeinsam, "laedt"> & ComponentProps<typeof Link>) {
  const inhalt = { art, symbol, nurSymbol, children };
  return (
    <Link title={kurzinfo(inhalt)} className={klasse(art, nurSymbol, className)} {...rest}>
      <Inhalt {...inhalt} />
    </Link>
  );
}
