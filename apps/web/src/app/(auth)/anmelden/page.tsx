import type { Metadata } from "next";
import { Anmelden } from "@/components/auth-formulare";

export const metadata: Metadata = { title: "Anmelden" };

export default async function Seite({ searchParams }: PageProps<"/anmelden">) {
  const { weiter } = await searchParams;
  return <Anmelden weiter={typeof weiter === "string" ? weiter : undefined} />;
}
