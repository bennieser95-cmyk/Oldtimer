import type { Metadata } from "next";
import { Termine } from "./termine";

export const metadata: Metadata = { title: "Termine" };

export default function Seite() {
  return <Termine />;
}
