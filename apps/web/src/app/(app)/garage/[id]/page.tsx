import type { Metadata } from "next";
import { FahrzeugSeite } from "@/components/fahrzeug/seite";

export const metadata: Metadata = { title: "Fahrzeug" };

export default async function Seite({ params }: PageProps<"/garage/[id]">) {
  const { id } = await params;
  return <FahrzeugSeite key={id} id={id} />;
}
