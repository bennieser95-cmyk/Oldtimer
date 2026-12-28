import { CircleAlert, CircleCheck, CircleHelp, Clock, type LucideIcon } from "lucide-react";
import { TEXTE, type Ampel } from "@oldtimer/shared";
import { kl } from "@/lib/klassen";

const AMPEL: Record<Ampel, [LucideIcon, string]> = {
  ok: [CircleCheck, "text-ok"], bald: [Clock, "text-bald"], faellig: [CircleAlert, "text-faellig"], unbekannt: [CircleHelp, "text-text2"],
};

/** Zustand immer mit Symbol und Wort, nie nur als Farbe. */
export function AmpelAnzeige({ ampel, className }: { ampel: Ampel; className?: string }) {
  const [S, farbe] = AMPEL[ampel];
  return (
    <span className={kl("inline-flex items-center gap-1.5 text-klein font-semibold whitespace-nowrap", farbe, className)}>
      <S className="size-[18px] shrink-0" aria-hidden="true" />
      {TEXTE.ampel[ampel]}
    </span>
  );
}

/** Balkenanzeige aus Konzept.jpg: große Zahl, darunter zehn Balken, leere schraffiert. */
export function Balkenanzeige({ prozent, titel, className }: { prozent: number | null; titel: string; className?: string }) {
  const voll = prozent == null ? 0 : Math.round(prozent / 10);
  return (
    <div
      className={kl("flex w-24 flex-col items-center", className)}
      {...(prozent == null ? { role: "img", "aria-label": `${titel}: keine Angabe` } : { role: "meter", "aria-label": titel, "aria-valuenow": prozent, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuetext": `${prozent} Prozent` })}
    >
      <p className="text-titel">{prozent == null ? "–" : `${prozent}%`}</p>
      <p className="mb-3 text-mini font-medium text-text2">{titel}</p>
      {Array.from({ length: 10 }, (_, i) => {
        const an = 10 - i <= voll;
        return <span key={i} className={kl("mb-1.5 max-h-7 last:mb-0 lg:max-h-10 min-h-3 flex-1 rounded-pille", an ? "bg-akzent-kraeftig" : "schraffur", !an && i === 0 ? "w-3/5" : !an && i === 1 ? "w-4/5" : "w-full")} />;
      })}
    </div>
  );
}
