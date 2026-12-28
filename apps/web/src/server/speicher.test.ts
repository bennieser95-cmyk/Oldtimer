import http from "node:http";
import type { AddressInfo } from "node:net";
import { buffer } from "node:stream/consumers";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { behaelterAnlegen, entfernen, lesen, lesestrom, nutzerEntfernen, schluesselListe, speichern } from "./speicher.ts";

/** Nachbau der benutzten Teile von Supabase Storage. */
const dateien = new Map<string, Buffer>();
const behaelter: { id: string; public: boolean }[] = [];
const server = http.createServer(async (req, res) => {
  const inhalt = await buffer(req), weg = `${req.method} ${req.url!.replace("/storage/v1/", "")}`;
  const json = (code: number, w: unknown) => res.writeHead(code, { "content-type": "application/json" }).end(JSON.stringify(w));
  if (req.headers.apikey !== "geheim" || req.headers.authorization !== "Bearer geheim") return json(403, {});
  if (weg === "GET bucket") return json(200, behaelter);
  if (weg === "POST bucket") return json(200, behaelter.push(JSON.parse(inhalt.toString())));
  if (weg === "POST object/list/dateien") {
    const { prefix, limit, offset } = JSON.parse(inhalt.toString());
    return json(200, [...dateien.keys()].filter((k) => k.startsWith(prefix)).sort().slice(offset, offset + Math.min(limit, 2)).map((k) => ({ name: k.slice(prefix.length) })));
  }
  if (weg === "DELETE object/dateien") return json(200, JSON.parse(inhalt.toString()).prefixes.map((k: string) => dateien.delete(k)));
  const [, art, schluessel] = /^(POST object|GET object\/authenticated)\/dateien\/(.+)$/.exec(weg) ?? [];
  if (art === "POST object") return json(200, dateien.set(schluessel!, inhalt).size);
  const d = dateien.get(schluessel!);
  return d ? res.end(d) : json(400, { statusCode: "404", error: "not_found" });
});

describe("Ablage bei Supabase", () => {
  beforeAll(async () => {
    await new Promise<void>((f) => server.listen(0, "127.0.0.1", f));
    vi.stubEnv("SUPABASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
    vi.stubEnv("SUPABASE_SECRET_KEY", "geheim");
  });
  afterAll(() => { vi.unstubAllEnvs(); server.close(); });

  it("legt den Behälter einmal und nicht öffentlich an", async () => {
    await behaelterAnlegen();
    await behaelterAnlegen();
    expect(behaelter).toEqual([{ id: "dateien", name: "dateien", public: false }]);
  });
  it("speichert, liest, listet über mehrere Seiten und löscht nur das Gewünschte", async () => {
    const inhalt = Buffer.from([0, 255, 10, 13]);
    for (const k of ["a/1", "a/2-400.webp", "a/3", "a/4", "a/5", "ab/1"]) await speichern(k, inhalt);
    expect(await lesen("a/1")).toEqual(inhalt);
    expect(await buffer(await lesestrom("a/2-400.webp"))).toEqual(inhalt);
    expect([...await schluesselListe("a")]).toEqual(["a/1", "a/2-400.webp", "a/3", "a/4", "a/5"]);
    await entfernen(["a/1"]);
    await expect(lesen("a/1")).rejects.toThrow("400");
    await nutzerEntfernen("a");
    expect([...dateien.keys()]).toEqual(["ab/1"]);
  });
  it("lehnt fremde Pfade und halbe Einstellungen ab", async () => {
    await expect(lesen("a/../ab/1")).rejects.toThrow("Ungültiger Schlüssel");
    vi.stubEnv("SUPABASE_SECRET_KEY", "");
    await expect(speichern("a/1", Buffer.from("x"))).rejects.toThrow("beide");
  });
});
