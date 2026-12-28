"use client";

import { useState } from "react";
import type { Bild, Fahrzeug } from "@oldtimer/shared";
import { useApi } from "@oldtimer/shared/hooks";
import { kl } from "@/lib/klassen";
import { Silhouette } from "../marke";

/**
 * Foto formatfüllend im runden Rahmen, sonst die Silhouette. Das Seitenverhältnis kommt über className.
 * `sizes` ist die angezeigte Breite, danach wählt der Browser 400, 1000 oder 2000 Pixel.
 */
export function Fahrzeugbild({ fahrzeug, bild = fahrzeug.bilder[0], sizes, sofort, className }: {
  fahrzeug: Pick<Fahrzeug, "marke" | "modell" | "bilder">;
  bild?: Bild;
  sizes: string;
  /** Für das große Bild oben auf der Seite: ohne verzögertes Laden. */
  sofort?: boolean;
  className?: string;
}) {
  const api = useApi();
  const [kaputt, setKaputt] = useState<string>();
  const name = `${fahrzeug.marke} ${fahrzeug.modell}`;
  const rahmen = kl("relative overflow-hidden rounded-karte bg-flaeche2", className);
  if (!bild || kaputt === bild.id)
    return (
      <div role="img" aria-label={bild ? `Foto von ${name} konnte nicht geladen werden` : `${name}, noch ohne Foto`} className={kl(rahmen, "grid place-items-center text-text2/45")}>
        <Silhouette className="w-3/5 max-w-md" />
      </div>
    );
  const url = (b: 400 | 1000 | 2000) => api.bildUrl(bild.id, b);
  return (
    <div className={rahmen}>
      <img
        key={bild.id} src={url(1000)} srcSet={`${url(400)} 400w, ${url(1000)} 1000w, ${url(2000)} 2000w`} sizes={sizes}
        width={bild.breite} height={bild.hoehe} alt={name} loading={sofort ? "eager" : "lazy"} fetchPriority={sofort ? "high" : undefined} decoding="async"
        onError={() => setKaputt(bild.id)}
        className="absolute inset-0 size-full object-cover"
      />
    </div>
  );
}
