import { rm } from "node:fs/promises";
import path from "node:path";
import { crc32, inflateRawSync } from "node:zlib";
import { eq, getTableColumns } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "@/server/db/index.ts";
import * as s from "@/server/db/schema.ts";
import { AUTO, bestand, datei, jpeg, konto, PDF, type Konto } from "./hilfe.ts";

/** Liest das ZIP über sein Inhaltsverzeichnis, wie ein Entpacker, und prüft jede Prüfsumme. */
function entpacken(zip: Buffer) {
  const ende = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  const dateien = new Map<string, Buffer>();
  let p = zip.readUInt32LE(ende + 16);
  for (let i = 0; i < zip.readUInt16LE(ende + 10); i++) {
    const [art, pruef, groesse, n, extra, kommentar, lokal] =
      [zip.readUInt16LE(p + 10), zip.readUInt32LE(p + 16), zip.readUInt32LE(p + 20), zip.readUInt16LE(p + 28), zip.readUInt16LE(p + 30), zip.readUInt16LE(p + 32), zip.readUInt32LE(p + 42)];
    const name = zip.toString("utf8", p + 46, p + 46 + n);
    const von = lokal + 30 + zip.readUInt16LE(lokal + 26) + zip.readUInt16LE(lokal + 28);
    const roh = zip.subarray(von, von + groesse);
    const inhalt = art === 8 ? inflateRawSync(roh) : roh;
    expect(crc32(inhalt)).toBe(pruef);
    expect(dateien.has(name)).toBe(false);
    dateien.set(name, inhalt);
    p += 46 + n + extra + kommentar;
  }
  return dateien;
}

/** Liest die CSV so, wie Excel es täte. */
function tabelle(inhalt: Buffer): Record<string, string>[] {
  const text = inhalt.toString("utf8");
  expect(text.startsWith("\ufeff")).toBe(true);
  const zeilen: string[][] = [];
  let zeile: string[] = [];
  for (const m of text.slice(1).matchAll(/("(?:[^"]|"")*"|[^;\r\n]*)(;|\r\n)/g)) {
    zeile.push(m[1]!.startsWith('"') ? m[1]!.slice(1, -1).replaceAll('""', '"') : m[1]!);
    if (m[2] === "\r\n") { zeilen.push(zeile); zeile = []; }
  }
  const [kopf, ...rest] = zeilen;
  return rest.map((z) => Object.fromEntries(kopf!.map((k, i) => [k, z[i]!])));
}

async function exportieren(k: Konto) {
  const r = await k.hol("/api/export");
  expect(r.status).toBe(200);
  expect(r.headers.get("content-type")).toBe("application/zip");
  expect(r.headers.get("content-disposition")).toMatch(/^attachment; filename="Oldtimer-Garage-Export-\d{4}-\d\d-\d\d\.zip"$/);
  expect(r.headers.get("cache-control")).toBe("private, no-store");
  expect(r.headers.get("x-content-type-options")).toBe("nosniff");
  return entpacken(Buffer.from(await r.arrayBuffer()));
}

const TABELLEN = { konto: s.user, fahrzeuge: s.fahrzeug, aufgaben: s.aufgabe, tankungen: s.tankung, termine: s.termin, kosten: s.kosten, dokumente: s.dokument, bilder: s.bild };
const speicherPfad = (k: Konto, name: string) => path.join(process.env.DATEIEN_ORDNER!, k.id, name);

describe("Export", () => {
  it("enthält alle Zeilen, Spalten und Dateien, gleiche Namen ohne Kollision, nichts Fremdes", async () => {
    const k = await konto("Jürgen Groß");
    const eins = await bestand(k);
    const zwei = await bestand(k); // gleiches Auto
    const fremd = await konto("Fremd");
    const fremdBestand = await bestand(fremd);
    await fremd.api.fahrzeuge.aendern(fremdBestand.fahrzeuge, { marke: "Geheim" });

    const beschreibung = 'Teile; "neu"\r\nÄÖÜß';
    await k.api.kosten.aendern(eins.kosten, { beschreibung });
    await k.api.aufgaben.aendern(eins.aufgaben, { titel: "=1+2", beschreibung: "'-schon mit Zeichen" });
    const doppelt = await k.api.dokumente.neu({ fahrzeugId: eins.fahrzeuge, titel: "x", art: "rechnung" }, PDF);
    await k.api.dokumente.neu({ fahrzeugId: eins.fahrzeuge, titel: "y", art: "rechnung" }, datei(Buffer.from("%PDF-1.7 anders"), "..\\..\\CON.exe", "application/pdf"));
    await k.api.stufeAendern("zuruecksetzen"); // Export geht auch kostenlos

    const zip = await exportieren(k);
    for (const [name, t] of Object.entries(TABELLEN)) {
      const zeilen = tabelle(zip.get(`${name}.csv`)!);
      expect(Object.keys(zeilen[0]!)).toEqual([...Object.keys(getTableColumns(t)), ...(name === "dokumente" || name === "bilder" ? ["pfad"] : [])]);
      expect(zeilen).toHaveLength(name === "konto" ? 1 : name === "dokumente" ? 4 : 2);
    }
    expect(tabelle(zip.get("konto.csv")!)[0]).toMatchObject({ id: k.id, email: k.email, name: "Jürgen Groß" });
    expect(tabelle(zip.get("kosten.csv")!).find((z) => z.id === eins.kosten)).toMatchObject({ beschreibung, betragCent: "100" });
    expect(tabelle(zip.get("aufgaben.csv")!).find((z) => z.id === eins.aufgaben)).toMatchObject({ titel: "'=1+2", beschreibung: "''-schon mit Zeichen" });
    expect(tabelle(zip.get("tankungen.csv")!)[0]).toMatchObject({ liter: "40,5", vollgetankt: "nein", tankstelle: "" });
    expect(zip.get("LIESMICH.txt")!.toString()).toContain("Fahrzeugmappe.pdf");
    expect([...zip.values()].some((v) => v.includes("Geheim") || v.includes(fremd.id) || v.includes(fremdBestand.fahrzeuge))).toBe(false);

    const namen = [...zip.keys()];
    expect(namen.filter((n) => n.endsWith("/Fahrzeugmappe.pdf"))).toEqual(["Škoda Größe äöüß/Fahrzeugmappe.pdf", "Škoda Größe äöüß (2)/Fahrzeugmappe.pdf"]);
    expect(zip.get("Škoda Größe äöüß/Fahrzeugmappe.pdf")!.subarray(0, 5).toString()).toBe("%PDF-");
    expect(namen).toContain("Škoda Größe äöüß/Dokumente/Rechnung März.pdf");
    expect(namen).toContain("Škoda Größe äöüß/Dokumente/Rechnung März (2).pdf");
    expect(namen.every((n) => !n.includes("..\\") && !n.split("/").includes(".."))).toBe(true);

    for (const z of tabelle(zip.get("dokumente.csv")!)) expect(zip.get(z.pfad!)).toHaveLength(Number(z.groesse));
    expect(zip.get(tabelle(zip.get("dokumente.csv")!).find((z) => z.id === doppelt.id)!.pfad!)).toEqual(Buffer.from(await PDF.arrayBuffer()));
    for (const b of [eins.bilder, zwei.bilder]) {
      const pfad = tabelle(zip.get("bilder.csv")!).find((z) => z.id === b)!.pfad!;
      expect(pfad).toMatch(/\/Fotos\/01\.webp$/);
      expect(zip.get(pfad)).toEqual(Buffer.from(await (await k.hol(`/api/bilder/${b}?b=2000`)).arrayBuffer()));
    }
  });

  it("fehlende Dateien brechen nichts ab, abgelaufenes Abo auch nicht", async () => {
    const k = await konto();
    const b = await bestand(k);
    await db.update(s.stufe).set({ einmalAm: null, aboBis: new Date(0) }).where(eq(s.stufe.nutzerId, k.id));
    await rm(speicherPfad(k, b.dokumente));
    await rm(speicherPfad(k, `${b.bilder}-2000.webp`));

    const zip = await exportieren(k);
    const fehlt = zip.get("FEHLENDE-DATEIEN.txt")!.toString();
    expect(fehlt).toContain("Rechnung März.pdf");
    expect(fehlt).toContain("Fotos/01.webp");
    expect(tabelle(zip.get("stufe.csv")!)).toMatchObject([{ nutzerId: k.id, einmalAm: "", aboBis: "1970-01-01T00:00:00.000Z" }]);
    expect(tabelle(zip.get("dokumente.csv")!)[0]!.pfad).toBe("");
    expect([...zip.keys()].some((n) => n.endsWith("Fahrzeugmappe.pdf"))).toBe(true);
  });

  it("leeres Konto", async () => {
    const k = await konto("Leer", { kostenlos: true });
    const zip = await exportieren(k);
    expect([...zip.keys()].sort()).toEqual(["LIESMICH.txt", "stufe.csv", ...Object.keys(TABELLEN).map((n) => `${n}.csv`)].sort());
    expect(tabelle(zip.get("fahrzeuge.csv")!)).toEqual([]);
  });

  it("ein Abbruch mittendrin stört nicht", async () => {
    const k = await konto();
    await k.api.fahrzeuge.neu(AUTO);
    const f = await k.api.fahrzeuge.neu(AUTO);
    for (let i = 0; i < 3; i++) await k.api.fahrzeuge.bildHochladen(f.id, datei(await jpeg(2000, 1500).toBuffer(), "a.jpg", "image/jpeg"));
    const leser = (await k.hol("/api/export")).body!.getReader();
    await leser.read();
    await leser.cancel();
    expect((await exportieren(k)).size).toBeGreaterThan(10);
  });
});
