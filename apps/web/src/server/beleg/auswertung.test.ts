import { describe, expect, it } from "vitest";
import { abgleichen, auswerten, type Zeile } from "./auswertung.ts";

const zeilen = (text: string, sicher = 95): Zeile[] => text.split("\n").map((z) => z.split(" ").map((t) => ({ text: t, sicher })));
const lies = (text: string, sicher?: number) => auswerten(zeilen(text, sicher), "2026-12-28");
const TANK = "Tankstelle\nDatum 03.06.2026\nSäule 3\nSuper E5 42,13 l\n1,859 EUR/l\nSumme 78,32 EUR\nBar gegeben 100,00";

describe("Beleg auswerten", () => {
  it("liest einen Tankbeleg", () =>
    expect(lies(TANK)).toEqual({ datum: "2026-06-03", betragCent: 7832, art: "tankung", liter: 42.13 }));
  it("rät bei unsicherer Lesung nicht", () => expect(lies(TANK, 40)).toMatchObject({ datum: null, betragCent: null }));
  it.each([
    "Datum 31.02.2026", "Datum 29.12.2026", "fällig am 01.02.2026", "Datum 01.02.2026\nDatum 02.02.2026",
    "3.01.2026", // angeschnitten: 13., 23. oder 03.
  ])("kein Datum aus %j", (t) => expect(lies(t).datum).toBeNull());
  it.each([
    ["Rechnungsdatum: 2026-04-14\nLeistungsdatum: 09.04.2026", "2026-04-14"],
    ["Lieferdatum 09.04.26", "2026-04-09"],
    ["Beitragsrechnung 10.12.2026\nfallig am 01.01.2027", "2026-12-10"],
  ])("Datum aus %j", (t, d) => expect(lies(t).datum).toBe(d));
  it.each([
    "Netto 100,00\nBar gegeben 120,00", "42,00", "Gesamtbetrag 95,20\nGesamtbetrag 59,20",
    "Teil 200,00\nSumme 38,00", "Netto 100,00\nMwSt 19,00\nGesamt 110,00", "Gesamtbetrag 3?,4 1,9\nSumme 20,00",
  ])("kein Betrag aus %j", (t) => expect(lies(t).betragCent).toBeNull());
  it("nimmt den Endbetrag vor der Zwischensumme", () =>
    expect(lies("Zwischensumme 1.000,00\nMwSt 19% 190,00\nZu zahlen 1.190,00 EUR").betragCent).toBe(119000));
  it("lässt Liter leer, wenn Menge mal Preis nicht passt", () =>
    expect(lies(TANK.replace("42,13", "12,13")).liter).toBeNull());
  it("nimmt eine Menge ohne Einheit nur, wenn die Rechnung aufgeht", () => {
    expect(lies(TANK.replace("42,13 l", "42,13|")).liter).toBe(42.13);
    expect(lies(TANK.replace("42,13 l", "43,13|")).liter).toBeNull();
  });
  it("versteht Punkt statt Komma, aber keine Uhrzeit als Betrag", () => {
    expect(lies(TANK.replaceAll(",", "."))).toEqual(lies(TANK));
    expect(lies("Summe 12.30 Uhr").betragCent).toBeNull();
  });
  it("gibt bei widersprüchlichen Arten keine an", () => expect(lies("Versicherung Waschanlage").art).toBeNull());
  it("lässt bei zwei verschiedenen Lesungen das Feld leer", () => {
    const a = { datum: "2026-01-01", betragCent: 100, art: "teile", liter: null } as const;
    expect(abgleichen(a, { ...a, datum: null, betragCent: 200 })).toEqual({ ...a, betragCent: null });
    // Eine dritte Lesung entscheidet den Widerspruch nicht.
    expect(abgleichen(a, { ...a, betragCent: 200 }, a).betragCent).toBeNull();
  });
});
