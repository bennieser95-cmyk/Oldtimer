"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { useHinweise } from "@oldtimer/shared/hinweis";

/** Sitzt einmal im Anbieter. Auslösen mit hinweis("Gespeichert") aus @oldtimer/shared/hinweis. */
export function Hinweise() {
  const liste = useHinweise();
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-28 z-50 flex flex-col items-center gap-2 lg:bottom-6">
      {liste.map((h) => {
        const S = h.art === "ok" ? CircleCheck : CircleAlert;
        return (
          <p key={h.id} className="flex items-center gap-2.5 rounded-pille bg-leiste py-3 pr-5 pl-4 text-klein font-medium text-auf-leiste shadow-lg transition-[opacity,translate] duration-200 ease-ruhig starting:translate-y-2 starting:opacity-0">
            <S className="size-5 shrink-0 text-akzent" aria-hidden="true" />
            {h.text}
          </p>
        );
      })}
    </div>
  );
}
