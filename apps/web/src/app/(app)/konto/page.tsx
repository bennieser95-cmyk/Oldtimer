import type { Metadata } from "next";
import { Konto } from "./konto";

export const metadata: Metadata = { title: "Konto" };

export default function Seite() {
  return <Konto />;
}
