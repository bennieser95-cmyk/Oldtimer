import type { Metadata } from "next";
import { PasswortVergessen } from "@/components/auth-formulare";

export const metadata: Metadata = { title: "Passwort vergessen" };

export default function Seite() {
  return <PasswortVergessen />;
}
