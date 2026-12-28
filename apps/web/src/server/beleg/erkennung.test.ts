import { afterEach, describe, expect, it, vi } from "vitest";
import { jpeg } from "../../../tests/api/hilfe.ts";
import { Ausgelastet, BildUnlesbar, erkennen, FRIST_MS, MAX_OFFEN, Zeitgrenze } from "./erkennung.ts";

// Ein Worker, der auf Wunsch hängt.
const t = vi.hoisted(() => ({ haengt: false, gestartet: 0, beendet: 0 }));
vi.mock("tesseract.js", () => ({
  OEM: {}, PSM: {},
  createWorker: async () => {
    t.gestartet++;
    return {
      setParameters: async () => {},
      recognize: () => (t.haengt ? new Promise(() => {}) : Promise.resolve({ data: { blocks: [] } })),
      terminate: async () => { t.beendet++; },
    };
  },
}));
afterEach(() => { vi.useRealTimers(); });

const LEER = { datum: null, betragCent: null, art: null, liter: null };

describe("Warteschlange der Erkennung", () => {
  it("nimmt nur begrenzt viele an, mit einem Worker", async () => {
    const bild = await jpeg().toBuffer();
    const laufend = Array.from({ length: MAX_OFFEN }, () => erkennen(bild));
    await expect(erkennen(bild)).rejects.toBeInstanceOf(Ausgelastet);
    expect(await Promise.all(laufend)).toEqual(laufend.map(() => LEER));
    expect(t.gestartet).toBe(1);
  });
  it("ersetzt einen hängenden Worker", async () => {
    const bild = await jpeg().toBuffer();
    t.haengt = true;
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const haengend = expect(erkennen(bild)).rejects.toBeInstanceOf(Zeitgrenze);
    await vi.waitFor(() => expect(vi.getTimerCount()).toBe(1));
    await vi.advanceTimersByTimeAsync(FRIST_MS);
    await haengend;
    vi.useRealTimers();
    t.haengt = false;
    expect(await erkennen(bild)).toEqual(LEER);
    expect([t.gestartet, t.beendet]).toEqual([2, 1]);
  });
  it("meldet ein kaputtes Bild", async () =>
    expect(erkennen(Buffer.from([0xff, 0xd8, 0xff, 0]))).rejects.toBeInstanceOf(BildUnlesbar));
});
