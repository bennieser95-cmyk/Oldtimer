import type { Metadata } from "next";
import { Registrieren } from "@/components/auth-formulare";

export const metadata: Metadata = { title: "Konto anlegen" };

export default function Seite() {
  return <Registrieren />;
}
