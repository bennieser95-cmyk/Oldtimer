import { describe, expect, it } from "vitest";
import {
  apiErstellen, aufgabePatch, druckAmpel, durchschnittsverbrauch, erinnerungAm, euroText, fahrzeugPatch, kostenUebersicht, kwAusPs, plusMonate, pruefpunkte,
  tageBis, verbrauchJeTankung, zahlLesen, zahlText, type Fahrzeug, type Kosten, type Tankung, type Termin,
} from "./index.ts";

const heute = "2026-12-28";
const tank = (id: string, kmStand: number, liter: number, vollgetankt = true) =>
  ({ id, kmStand, liter, vollgetankt, datum: heute, betragCent: 5000, erstelltAm: id }) as Tankung;
const wagen = (x: Partial<Fahrzeug>) => ({ kmStand: 50_000, ...x }) as Fahrzeug;
const punkt = (x: Partial<Fahrzeug>, s: string) => pruefpunkte(wagen(x), heute).find((p) => p.schluessel === s)!;

describe("Verbrauch", () => {
  it("rechnet Teilbetankungen in die nächste Volltankung ein", () => {
    const t = [tank("a", 1000, 40), tank("b", 1200, 10, false), tank("c", 1500, 40)];
    expect(verbrauchJeTankung(t).get("c")).toBeCloseTo(10);
    expect(verbrauchJeTankung(t).has("a")).toBe(false);
    expect(durchschnittsverbrauch(t)).toBeCloseTo(10);
  });
  it("teilt nie durch null", () => {
    expect(durchschnittsverbrauch([tank("a", 1000, 40), tank("b", 1000, 5)])).toBeNull();
    expect(durchschnittsverbrauch([])).toBeNull();
  });
});

describe("Ampel", () => {
  it("bewertet Reifendruck ohne Gleitkommafehler", () => {
    expect(druckAmpel(2.1, 2.0)).toBe("ok");
    expect(druckAmpel(2.1, 1.9)).toBe("bald");
    expect(druckAmpel(2.1, 1.6)).toBe("faellig");
    expect(druckAmpel(2.1, null)).toBe("unbekannt");
  });
  it("nimmt beim Öl den früheren Anlass aus Strecke und Zeit", () => {
    expect(punkt({ oelwechselKm: 45_000, oelIntervallKm: 10_000, oelwechselAm: "2025-01-01", oelIntervallMonate: 12 }, "oel").ampel).toBe("faellig");
    expect(punkt({ oelwechselKm: 40_500, oelIntervallKm: 10_000 }, "oel").ampel).toBe("bald");
    expect(punkt({}, "oel").ampel).toBe("unbekannt");
    expect(punkt({ oelwechselKm: 49_100, oelIntervallKm: 10_000 }, "oel").hinweis).toBe("noch 9.100 km");
  });
  it("bewertet HU und Reifenalter", () => {
    expect(punkt({ huFaelligAm: "2026-12-27" }, "hu").ampel).toBe("faellig");
    expect(punkt({ huFaelligAm: heute }, "hu").ampel).toBe("bald");
    expect(punkt({ huFaelligAm: "2027-06-01" }, "hu").ampel).toBe("ok");
    expect(punkt({ reifenBaujahrVorne: 2025, reifenBaujahrHinten: 2016 }, "reifenalter").ampel).toBe("faellig");
  });
});

describe("Datum, Zahlen, Kosten", () => {
  it("rechnet Monatsenden und Zeitumstellung richtig", () => {
    expect(plusMonate("2026-01-31", 1)).toBe("2026-02-28");
    expect(tageBis("2027-04-01", "2027-03-01")).toBe(31);
  });
  it("liest und schreibt deutsche Zahlen", () => {
    expect([zahlLesen("1.234,5"), zahlLesen("2,1"), zahlLesen("2.1"), zahlLesen("57.300"), zahlLesen("abc"), zahlLesen("")]).toEqual([1234.5, 2.1, 2.1, 57300, null, null]);
    expect(zahlText(57300)).toBe("57.300");
    expect(euroText(123456)).toBe("1.234,56 €");
    expect(kwAusPs(231)).toBe(170);
  });
  it("zählt Tankungen als Kraftstoff und filtert nach Jahr", () => {
    const k = [{ kategorie: "teile", datum: "2025-05-01", betragCent: 100 }, { kategorie: "teile", datum: "2026-05-01", betragCent: 200 }] as Kosten[];
    const u = kostenUebersicht(k, [tank("a", 1, 1)], 2026);
    expect(u.summe).toBe(5200);
    expect(u.jeArt).toEqual({ teile: 200, kraftstoff: 5000 });
    expect(u.jeMonat[4]).toBe(200);
  });
  it("plant Erinnerungen nur in der Zukunft", () => {
    const t = { datum: "2027-01-10", erinnerungTage: 7, erledigt: false } as Termin;
    expect(erinnerungAm(t, new Date(2026, 11, 28))).toEqual(new Date(2027, 0, 3, 9));
    expect(erinnerungAm(t, new Date(2027, 0, 5))).toBeNull();
  });
});

it("setzt beim Ändern keine Felder, die nicht geschickt wurden", () => {
  expect(fahrzeugPatch.parse({ kmStand: 5 })).toEqual({ kmStand: 5 });
  expect(aufgabePatch.parse({ erledigtAm: null })).toEqual({ erledigtAm: null });
});

it("meldet unlesbare Zahlen am Feld, statt sie als leer zu speichern", async () => {
  await expect(apiErstellen().fahrzeuge.aendern("x", { hubraumCcm: NaN, kmStand: 5 })).rejects.toMatchObject({ status: 400, felder: { hubraumCcm: "Bitte eine Zahl angeben" } });
});
