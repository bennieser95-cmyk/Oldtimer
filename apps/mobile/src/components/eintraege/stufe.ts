import { datumText, heuteIso, type Stufe, type Stufenart } from "@oldtimer/shared";

export const STUFENNAME: Record<Stufenart, string> = { kostenlos: "Kostenlos", test: "Test", abo: "Jahresabo", einmal: "Einmalkauf" };

export function stufenEnde({ art, bis }: Stufe) {
  if (!bis) return undefined;
  const tag = datumText(heuteIso(new Date(bis)));
  return art === "test" ? `Test läuft bis ${tag} und endet von selbst.` : `Läuft bis ${tag}.`;
}
