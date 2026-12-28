import type { Metadata } from "next";
import { KostenSeite } from "./kosten";

export const metadata: Metadata = { title: "Kosten" };

export default async function Seite({ searchParams }: PageProps<"/kosten">) {
  const { fahrzeug, beleg } = await searchParams;
  return <KostenSeite fahrzeug={typeof fahrzeug === "string" ? fahrzeug : undefined} beleg={beleg === "1"} />;
}
