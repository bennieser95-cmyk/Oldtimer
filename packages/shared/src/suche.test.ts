import { expect, it } from "vitest";
import { passt, sortiert, type Fahrzeug } from "./index.ts";

const auto = { marke: "Citroën", modell: "Méhari Müller", kennzeichen: "M-AB 1234 H" };
it.each(["citroen", "CITROËN", "muller", "mueller", "Müller", "mab1234", "m-ab 12", "citroen mehari", ""])("findet %s", (s) => expect(passt(auto, s)).toBe(true));
it.each(["porsche", "citroen porsche", "9999"])("findet nicht %s", (s) => expect(passt(auto, s)).toBe(false));
it("sortiert Zahlen richtig und Fahrzeuge ohne Kennzeichen ans Ende", () => {
  const liste = [{ marke: "VW", modell: "Käfer", kennzeichen: null }, { marke: "Audi", modell: "100", kennzeichen: "B-X 10" }, { marke: "BMW", modell: "2002", kennzeichen: "B-X 9" }] as Fahrzeug[];
  expect(sortiert(liste, "marke").map((f) => f.marke)).toEqual(["Audi", "BMW", "VW"]);
  expect(sortiert(liste, "kennzeichen").map((f) => f.marke)).toEqual(["BMW", "Audi", "VW"]);
});
