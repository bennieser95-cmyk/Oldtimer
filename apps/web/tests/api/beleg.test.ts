import { execFile } from "node:child_process";
import { readdir } from "node:fs/promises";
import { promisify } from "node:util";
import { MAX_BILD_BYTES } from "@oldtimer/shared";
import { beforeAll, describe, expect, it } from "vitest";
import { ENTWICKLUNG } from "../belege/entwicklung.ts";
import { zeichnen } from "../belege/zeichnen.ts";
import { datei, konto, PDF, type Konto } from "./hilfe.ts";

let k: Konto;
beforeAll(async () => { k = await konto(); });
const senden = (inhalt: File) => {
  const f = new FormData();
  f.append("datei", inhalt);
  return k.hol("/api/belege", { method: "POST", body: f });
};

describe("POST /api/belege", () => {
  it("liest einen Beleg und speichert nichts", async () => {
    const r = await senden(datei(await zeichnen(ENTWICKLUNG[0]), "tank.jpg", "image/jpeg"));
    expect([r.status, await r.json()]).toEqual([200, ENTWICKLUNG[0].soll]);
    expect(await readdir(`${process.env.DATEIEN_ORDNER}/${k.id}`).catch(() => [])).toEqual([]);
  });
  it.each([
    ["PDF", PDF, /PDF/],
    ["HEIC", datei(Buffer.from("\0\0\0\x18ftypheic\0\0\0\0heicmif1"), "a.heic", "image/heic"), /HEIC/],
    ["Text mit Bildendung", datei(Buffer.from("hallo"), "a.jpg", "image/jpeg"), /Erlaubt sind/],
    ["kaputtes JPEG", datei(Buffer.from([0xff, 0xd8, 0xff, 0]), "a.jpg", "image/jpeg"), /beschädigt/],
  ])("lehnt ab: %s", async (_, inhalt, meldung) => {
    const r = await senden(inhalt);
    expect(r.status).toBe(415);
    expect((await r.json()).fehler).toMatch(meldung);
  });
  it("begrenzt die Größe", async () =>
    expect((await senden(datei(new Uint8Array(MAX_BILD_BYTES + 1), "a.jpg", "image/jpeg"))).status).toBe(413));

  it("kommt ohne Netz aus und legt keinen Cache an", async () => {
    const { stdout } = await promisify(execFile)(process.execPath, ["--require", "./tests/belege/netzsperre.cjs", "tests/belege/ein-beleg.ts"], { timeout: 60_000 });
    expect(JSON.parse(stdout.trim().split("\n").at(-1)!)).toEqual(ENTWICKLUNG[0].soll);
    expect((await readdir(".")).filter((n) => n.endsWith(".traineddata"))).toEqual([]);
  }, 60_000);
});
