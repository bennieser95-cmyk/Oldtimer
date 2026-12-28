import type { Metadata } from "next";
import { Garage } from "@/components/fahrzeug/garage";

export const metadata: Metadata = { title: "Garage" };

export default function Seite() {
  return <Garage />;
}
