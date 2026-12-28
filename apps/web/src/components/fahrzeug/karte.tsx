import Link from "next/link";
import { fahrzeugAmpel, type Fahrzeug } from "@oldtimer/shared";
import { AmpelAnzeige } from "@/components/ui/anzeige";
import { Fahrzeugbild } from "@/components/ui/fahrzeugbild";

/** Fotokarte der Garage mit schwarzer Namenspille. Die ganze Karte führt zum Fahrzeug. */
export function FahrzeugKarte({ fahrzeug: f, sofort }: { fahrzeug: Fahrzeug; sofort?: boolean }) {
  return (
    <Link href={`/garage/${f.id}`} prefetch className="block rounded-karte">
      <span className="relative block">
        <Fahrzeugbild fahrzeug={f} sofort={sofort} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="aspect-[16/10]" />
        <span title={`${f.marke} ${f.modell}`} className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] truncate rounded-pille bg-leiste px-4 py-2 text-klein font-semibold text-auf-leiste">
          {f.marke} {f.modell}
        </span>
      </span>
      <span className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2">
        <span className="truncate text-klein text-text2">{f.kennzeichen || "Ohne Kennzeichen"}</span>
        <AmpelAnzeige ampel={fahrzeugAmpel(f)} />
      </span>
    </Link>
  );
}
