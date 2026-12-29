import { afterEach, expect, it, vi } from "vitest";
import { apiErstellen, FRIST } from "./api.ts";
import { pruefen } from "./anmeldung.ts";

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

/** Ein Server, der nie antwortet. */
function haengt() {
  vi.useFakeTimers();
  const signale: AbortSignal[] = [];
  vi.stubGlobal("fetch", (_: string, init: RequestInit) => { signale.push(init.signal!); return new Promise(() => {}); });
  return signale;
}
const stand = (p: Promise<unknown>) => {
  const s = { fehler: null as { status: number; message: string } | null };
  p.catch((e) => { s.fehler = e; });
  return s;
};

it("bricht eine hängende Anfrage ab und meldet es", async () => {
  const signale = haengt();
  const s = stand(apiErstellen().fahrzeuge.liste());
  await vi.advanceTimersByTimeAsync(FRIST.normal - 1);
  expect(s.fehler).toBeNull();
  await vi.advanceTimersByTimeAsync(1);
  expect(s.fehler).toMatchObject({ status: 408, message: expect.stringContaining("erneut versuchen") });
  expect(signale[0]!.aborted).toBe(true);
});

it("wartet auch auf den Inhalt nur bis zur Frist", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", async () => ({ ok: true, status: 200, json: () => new Promise(() => {}) }));
  const s = stand(apiErstellen().stufe());
  await vi.advanceTimersByTimeAsync(FRIST.normal);
  expect(s.fehler?.status).toBe(408);
});

it("lässt Uploads länger laufen", async () => {
  haengt();
  const s = stand(apiErstellen().fahrzeuge.bildHochladen("f", new Blob(["x"])));
  await vi.advanceTimersByTimeAsync(FRIST.lang - 1);
  expect(s.fehler).toBeNull();
  await vi.advanceTimersByTimeAsync(1);
  expect(s.fehler?.status).toBe(408);
});

it("gilt auch für die Anmeldung", async () => {
  vi.useFakeTimers();
  const s = stand(pruefen(new Promise<never>(() => {})));
  await vi.advanceTimersByTimeAsync(FRIST.normal);
  expect(s.fehler?.status).toBe(408);
});
