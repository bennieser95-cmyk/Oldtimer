import type { Metadata } from "next";
import { PasswortNeu } from "@/components/auth-formulare";

// Der Token steht in der Adresse und darf nicht als Herkunft an andere Seiten gehen.
export const metadata: Metadata = { title: "Neues Passwort", referrer: "no-referrer" };

export default async function Seite({ searchParams }: PageProps<"/passwort-neu">) {
  const { token } = await searchParams;
  return <PasswortNeu token={typeof token === "string" ? token : undefined} />;
}
