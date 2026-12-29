"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, CarFront, CircleUserRound, House, Wallet, type LucideIcon } from "lucide-react";
import { kl } from "@/lib/klassen";
import { Marke } from "./marke";

const ZIELE = [
  { href: "/start", text: "Start", symbol: House },
  { href: "/garage", text: "Garage", symbol: CarFront },
  { href: "/termine", text: "Termine", symbol: CalendarDays },
  { href: "/kosten", text: "Kosten", symbol: Wallet },
];
const KONTO = { href: "/konto", text: "Konto", symbol: CircleUserRound };

/** Handy: schwarze Pille unten, wie in farbschema.jpg. Ab 1024 px dieselbe Pille oben in der Mitte, Logo links, Konto rechts. */
export function Navigation() {
  const pfad = usePathname();
  const aktiv = (href: string) => pfad === href || pfad.startsWith(`${href}/`);
  return (
    <header className="z-40 lg:sticky lg:top-0 lg:bg-hintergrund">
      <div className="lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:px-8 lg:py-4">
        <Link href="/start" className="hidden justify-self-start rounded-pille lg:block"><Marke /></Link>
        <nav aria-label="Hauptbereiche" className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-sm rounded-pille bg-leiste p-1.5 text-auf-leiste shadow-lg lg:static lg:max-w-none lg:shadow-none">
          <ul className="flex justify-between lg:gap-1">
            {ZIELE.map((z) => <li key={z.href} className="min-w-0"><Ziel {...z} aktiv={aktiv(z.href)} /></li>)}
            <li className="min-w-0 lg:hidden"><Ziel {...KONTO} aktiv={aktiv(KONTO.href)} /></li>
          </ul>
        </nav>
        <Link
          href={KONTO.href}
          aria-current={aktiv(KONTO.href) ? "page" : undefined}
          className={kl("hidden min-h-11 items-center gap-2 justify-self-end rounded-pille px-4 text-klein font-semibold transition-colors duration-150 lg:flex", aktiv(KONTO.href) ? "bg-akzent text-auf-akzent" : "bg-flaeche hover:bg-linie")}
        >
          <CircleUserRound className="size-5" aria-hidden="true" />{KONTO.text}
        </Link>
      </div>
    </header>
  );
}

function Ziel({ href, text, symbol: S, aktiv }: { href: string; text: string; symbol: LucideIcon; aktiv: boolean }) {
  return (
    <Link href={href} aria-current={aktiv ? "page" : undefined} className={kl("flex items-center rounded-pille transition-colors duration-150 focus-visible:outline-auf-leiste lg:pr-5", aktiv ? "lg:bg-auf-leiste/12" : "text-auf-leiste/70 hover:text-auf-leiste lg:hover:bg-auf-leiste/8")}>
      <span className={kl("grid aspect-square w-13 max-w-full place-items-center rounded-pille transition-colors duration-150 lg:size-11", aktiv && "bg-akzent text-auf-akzent")}>
        <S className="size-[22px] lg:size-5" aria-hidden="true" />
      </span>
      <span className={kl("sr-only text-klein font-semibold lg:not-sr-only", aktiv && "lg:pl-2.5")}>{text}</span>
    </Link>
  );
}
