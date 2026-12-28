import type { Metadata } from "next";
import { Uebersicht } from "@/components/fahrzeug/uebersicht";

export const metadata: Metadata = { title: "Start" };

export default function Seite() {
  return <Uebersicht />;
}
