import { afterEach, describe, expect, it, vi } from "vitest";
import { antwortMerken, datenVergessen } from "@/server/cache.ts";
import { pool } from "@/server/db/index.ts";
import { AUTO, bestand, konto, PASSWORT, post } from "./hilfe.ts";

/** Zählt die Abfragen an die Datenbank. */
async function abfragen(tun: () => Promise<unknown>) {
  const spion = vi.spyOn(pool, "query");
  await tun();
  const n = spion.mock.calls.length;
  spion.mockRestore();
  return n;
}
afterEach(() => { vi.restoreAllMocks(); });

describe("Cache", () => {
  it("fragt beim zweiten Mal die Datenbank nicht, nach einer Änderung stimmt der neue Wert", async () => {
    const k = await konto();
    const f = await k.api.fahrzeuge.neu(AUTO);
    expect(await abfragen(() => k.api.fahrzeuge.liste())).toBeGreaterThan(0);
    expect(await abfragen(() => k.api.fahrzeuge.liste())).toBe(0);
    await k.api.fahrzeuge.aendern(f.id, { marke: "Neu" });
    expect((await k.api.fahrzeuge.liste())[0]!.marke).toBe("Neu");
    expect((await k.api.fahrzeuge.eins(f.id)).marke).toBe("Neu");
  });

  it("gibt nie Daten oder Fotos eines anderen Kontos heraus", async () => {
    const [a, b] = [await konto("A"), await konto("B")];
    const mein = await bestand(a);
    await a.api.fahrzeuge.liste();
    const pfad = `/api/bilder/${mein.bilder}?b=400`;
    expect((await a.hol(pfad)).status).toBe(200);
    expect(await abfragen(async () => expect((await a.hol(pfad)).status).toBe(200))).toBe(0);
    expect(await b.api.fahrzeuge.liste()).toEqual([]);
    expect((await b.hol(pfad)).status).toBe(404);
    expect((await b.hol(`/api/fahrzeuge/${mein.fahrzeuge}`)).status).toBe(404);
  });

  it("gelöschte Fotos sind sofort weg", async () => {
    const k = await konto();
    const b = await bestand(k);
    const pfad = `/api/bilder/${b.bilder}?b=1000`;
    expect((await k.hol(pfad)).status).toBe(200);
    await k.hol(`/api/bilder/${b.bilder}`, { method: "DELETE" });
    expect((await k.hol(pfad)).status).toBe(404);
  });

  it("Abmelden und Konto löschen wirken sofort", async () => {
    const [k, l] = [await konto(), await konto()];
    for (const x of [k, l]) expect((await x.hol("/api/stufe")).status).toBe(200);
    expect((await post("/api/auth/sign-out", {}, { cookie: k.cookie })).status).toBe(200);
    expect((await k.hol("/api/stufe")).status).toBe(401);
    expect((await l.hol("/api/stufe")).status).toBe(200);
    expect((await post("/api/auth/delete-user", { password: PASSWORT }, { cookie: l.cookie })).status).toBe(200);
    expect((await l.hol("/api/stufe")).status).toBe(401);
  });

  it("eine alte Antwort, die eine Änderung überholt hat, wird nicht gemerkt", async () => {
    let fertig!: (r: Response) => void;
    const langsam = antwortMerken("n", "/x", () => new Promise((f) => { fertig = f; }));
    datenVergessen("n"); // Änderung, während noch geladen wird
    fertig(Response.json("alt"));
    expect(await (await langsam).json()).toBe("alt");
    expect(await (await antwortMerken("n", "/x", async () => Response.json("neu"))).json()).toBe("neu");
  });

  it("Fehler werden nicht gemerkt", async () => {
    const laden = vi.fn(async () => Response.json({}, { status: 404 }));
    for (let i = 0; i < 2; i++) expect((await antwortMerken("m", "/y", laden)).status).toBe(404);
    expect(laden).toHaveBeenCalledTimes(2);
  });
});
