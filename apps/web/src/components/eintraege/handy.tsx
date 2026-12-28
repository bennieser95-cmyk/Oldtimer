"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toQR } from "toqr";
import { CircleCheck, Monitor } from "lucide-react";
import { euroText } from "@oldtimer/shared";
import { useKosten, useTankungen } from "@oldtimer/shared/hooks";
import { Knopf } from "@/components/ui/knopf";

const ALLE_MS = 3000;
/** So weit reicht localhost nur bis zum eigenen Rechner, das Handy käme nie an. */
const NUR_HIER = ["localhost", "127.0.0.1", "[::1]"];

/** Immer schwarz auf weiß mit Ruhezone, auch im Dunkelmodus: Sonst lesen manche Kameras den Code nicht. */
function QrCode({ text }: { text: string }) {
  const felder = toQR(text), n = Math.sqrt(felder.length), rand = 4;
  let pfad = "";
  felder.forEach((dunkel, i) => { if (dunkel) pfad += `M${i % n} ${Math.floor(i / n)}h1v1h-1z`; });
  return (
    <svg viewBox={`${-rand} ${-rand} ${n + 2 * rand} ${n + 2 * rand}`} role="img" aria-label="QR-Code zur Beleg-Seite" shapeRendering="crispEdges" className="size-52 shrink-0 rounded-feld">
      <rect x={-rand} y={-rand} width="100%" height="100%" fill="white" />
      <path d={pfad} fill="black" />
    </svg>
  );
}

/** Schaut alle paar Sekunden nach, ob vom Handy ein neuer Eintrag angekommen ist. */
function useAngekommen() {
  const qc = useQueryClient();
  const kosten = useKosten(), tankungen = useTankungen();
  useEffect(() => {
    const laden = () => {
      if (document.visibilityState !== "visible") return;
      void qc.invalidateQueries({ queryKey: ["daten", "kosten"] });
      void qc.invalidateQueries({ queryKey: ["daten", "tankungen"] });
    };
    laden();
    const takt = setInterval(laden, ALLE_MS);
    return () => clearInterval(takt);
  }, [qc]);

  const jetzt = kosten.data && tankungen.data && kosten.isFetchedAfterMount && tankungen.isFetchedAfterMount
    ? [
      ...kosten.data.map((k) => ({ id: k.id, text: k.beschreibung, cent: k.betragCent })),
      ...tankungen.data.map((t) => ({ id: t.id, text: t.tankstelle || "Tankung", cent: t.betragCent })),
    ]
    : undefined;
  // Der erste frische Stand gilt als „schon da“.
  const [vorher, setVorher] = useState<Set<string>>();
  if (!vorher && jetzt) setVorher(new Set(jetzt.map((e) => e.id)));
  return vorher ? (jetzt ?? []).filter((e) => !vorher.has(e.id)) : [];
}

/** Am Computer: erklären, wie das Handy den Beleg scannt. */
export function AmComputer({ fahrzeugId, onDatei, onFertig }: { fahrzeugId?: string; onDatei: () => void; onFertig: () => void }) {
  const neu = useAngekommen();
  const erreichbar = !NUR_HIER.includes(location.hostname);
  const adresse = `${location.origin}/kosten?beleg=1${fahrzeugId ? `&fahrzeug=${fahrzeugId}` : ""}`;

  if (neu.length)
    return (
      <>
        <div role="status" className="flex gap-3">
          <CircleCheck className="mt-0.5 size-6 shrink-0 text-ok" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-abschnitt">Beleg ist angekommen</p>
            <ul className="mt-1">{neu.map((e) => <li key={e.id} className="break-words">{e.text}: <span className="font-semibold tabular-nums">{euroText(e.cent)}</span></li>)}</ul>
          </div>
        </div>
        <div className="mt-6 flex justify-end"><Knopf autoFocus onClick={onFertig}>Fertig</Knopf></div>
      </>
    );

  const schritte = [
    erreichbar ? "Scanne den QR-Code mit der Handykamera. Oder öffne die App Oldtimer Garage." : "Öffne die App Oldtimer Garage auf dem Handy.",
    "Melde dich mit demselben Konto an.",
    "Tippe unter Kosten auf „Beleg scannen“ und fotografiere den Beleg.",
    "Prüfe die Angaben und speichere.",
  ];
  return (
    <>
      <p className="font-semibold">Nimm zum Scannen dein Handy. Am Computer fehlt die passende Kamera.</p>
      <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        {erreichbar && <QrCode text={adresse} />}
        <ol className="list-decimal space-y-2 pl-5">{schritte.map((s) => <li key={s}>{s}</li>)}</ol>
      </div>
      <p className="mt-4 text-klein text-text2">
        {erreichbar ? <>Adresse für das Handy: <span className="break-all">{adresse}</span></> : "Diese Adresse gilt nur auf diesem Computer, deshalb gibt es hier keinen QR-Code. Nimm die App."}
      </p>
      <p className="mt-2 text-klein text-text2">Danach erscheint der Eintrag hier von selbst.</p>
      <div className="mt-4 flex justify-end"><Knopf art="still" symbol={Monitor} onClick={onDatei}>Bild von diesem Computer wählen</Knopf></div>
    </>
  );
}
