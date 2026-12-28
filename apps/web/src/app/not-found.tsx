"use client";

import { CarFront } from "lucide-react";
import { KnopfLink } from "@/components/ui/knopf";
import { Leerzustand } from "@/components/ui/zustand";

export default function NichtGefunden() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-lg content-center px-4">
      <Leerzustand symbol={CarFront} titel="Diese Seite gibt es nicht" text="Vielleicht ist der Link veraltet." aktion={<KnopfLink href="/start">Zum Start</KnopfLink>} />
    </main>
  );
}
