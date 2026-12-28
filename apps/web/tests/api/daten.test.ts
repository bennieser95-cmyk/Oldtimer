import { readdir } from "node:fs/promises";
import path from "node:path";
import { MAX_BILD_BYTES, MAX_BILDER } from "@oldtimer/shared";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/server/db/index.ts";
import * as s from "@/server/db/schema.ts";
import { anfrage, AUTO, bestand, cookieAus, datei, jpeg, konto, PASSWORT, PDF, post, type Konto } from "./hilfe.ts";

let k: Konto;
beforeAll(async () => { k = await konto(); });
const dateien = (nutzerId: string) => readdir(path.join(process.env.DATEIEN_ORDNER!, nutzerId)).catch(() => []);

describe("Fahrzeuge", () => {
  it("speichert alles wie eingegeben, Datum ohne Verschiebung", async () => {
    const f = await k.api.fahrzeuge.neu({ ...AUTO, erstzulassung: "1987-04-01", druckSollVorne: 2.1, notizen: "Grüße 🚗" });
    expect(f).toMatchObject({ ...AUTO, erstzulassung: "1987-04-01", druckSollVorne: 2.1, notizen: "Grüße 🚗", farbe: null, bilder: [] });
    expect(f.erstelltAm).toMatch(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/);
    expect(f).not.toHaveProperty("nutzerId");
    expect(await k.api.fahrzeuge.eins(f.id)).toEqual(f);
  });
  it("PATCH lässt nicht gesendete Felder stehen, null leert", async () => {
    const f = await k.api.fahrzeuge.neu({ ...AUTO, farbe: "Rot", baujahr: 1970 });
    expect(await k.api.fahrzeuge.aendern(f.id, { farbe: null })).toEqual({ ...f, farbe: null });
    expect(await k.api.fahrzeuge.aendern(f.id, {})).toEqual({ ...f, farbe: null });
  });
  it("meldet Fehler deutsch je Feld", async () => {
    await expect(k.api.fahrzeuge.neu({ ...AUTO, marke: " ", kmStand: -1, kraftstoff: "wasser" as never, erstzulassung: "2026-02-30" })).rejects.toMatchObject({
      status: 400, message: "Bitte die Eingaben prüfen.",
      felder: { marke: "Bitte ausfüllen", kmStand: "Mindestens 0", kraftstoff: "Bitte auswählen", erstzulassung: "Bitte ein gültiges Datum angeben" },
    });
    const r = await k.hol("/api/fahrzeuge", { method: "POST", body: "{kaputt" });
    expect([r.status, await r.json()]).toEqual([400, { fehler: "Die Anfrage ist ungültig.", felder: {} }]);
  });
  it("Werte, die nur die Datenbank ablehnt, geben 400 statt 500", async () => {
    await expect(k.api.fahrzeuge.neu({ ...AUTO, erstzulassung: "0000-01-01" })).rejects.toMatchObject({ status: 400 });
    await expect(k.api.fahrzeuge.neu({ ...AUTO, marke: "a\u0000b" })).rejects.toMatchObject({ status: 400 });
  });
  it("Löschen entfernt Einträge und Dateien", async () => {
    const n = await konto();
    const b = await bestand(n);
    expect(await dateien(n.id)).toHaveLength(4); // drei Bildbreiten und ein Dokument
    await n.api.fahrzeuge.loeschen(b.fahrzeuge);
    expect(await dateien(n.id)).toEqual([]);
    expect(await n.api.termine.liste()).toEqual([]);
  });
});

describe("Einträge", () => {
  it("PATCH lässt nicht gesendete Felder stehen", async () => {
    const b = await bestand(k);
    const [vorher] = await k.api.termine.liste(b.fahrzeuge);
    expect(await k.api.termine.aendern(b.termine, { ort: "Halle 3" })).toEqual({ ...vorher, ort: "Halle 3" });
    const [t] = await k.api.tankungen.liste(b.fahrzeuge);
    expect(await k.api.tankungen.aendern(b.tankungen, { notiz: "x" })).toEqual({ ...t, notiz: "x" });
    expect(await k.api.dokumente.aendern(b.dokumente, { titel: "Neu" })).toMatchObject({ titel: "Neu", art: "rechnung", dateiname: "Rechnung März.pdf", mime: "application/pdf" });
  });
});

describe("Tankungen", () => {
  const voll = { liter: 40, betragCent: 7000, vollgetankt: true };
  const stand = async (id: string) => { const f = await k.api.fahrzeuge.eins(id); return [f.kmStand, f.tankstandPct]; };
  it("heben km-Stand und Tank an", async () => {
    const { id: fahrzeugId } = await k.api.fahrzeuge.neu(AUTO); // 1000 km, 10 %
    const t = await k.api.tankungen.neu({ ...voll, fahrzeugId, datum: "2026-05-10", kmStand: 1200 });
    expect(await stand(fahrzeugId)).toEqual([1200, 100]);

    await k.api.fahrzeuge.aendern(fahrzeugId, { tankstandPct: 40 });
    await k.api.tankungen.neu({ ...voll, fahrzeugId, datum: "2026-05-01", kmStand: 1100 }); // älter: ändert nichts
    expect(await stand(fahrzeugId)).toEqual([1200, 40]);
    await k.api.tankungen.aendern(t.id, { notiz: "nur Text" }); // nur Notiz: Tank bleibt
    expect(await stand(fahrzeugId)).toEqual([1200, 40]);
    await k.api.tankungen.aendern(t.id, { kmStand: 1300 });
    expect(await stand(fahrzeugId)).toEqual([1300, 100]);

    await k.api.fahrzeuge.aendern(fahrzeugId, { tankstandPct: 40 });
    await k.api.tankungen.neu({ ...voll, fahrzeugId, datum: "2026-06-01", kmStand: 1400, vollgetankt: false }); // nicht voll: nur km
    expect(await stand(fahrzeugId)).toEqual([1400, 40]);
  });
});

describe("Bilder", () => {
  const hoch = (id: string, inhalt: Uint8Array, name = "a.jpg", typ = "image/jpeg") => k.api.fahrzeuge.bildHochladen(id, datei(inhalt, name, typ));
  let id: string;
  beforeAll(async () => { id = (await k.api.fahrzeuge.neu(AUTO)).id; });

  it("dreht, verkleinert und entfernt GPS", async () => {
    const mitGps = await jpeg(3000, 1500).withExif({ IFD0: { Make: "GeheimKamera" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "52/1 30/1 0/1" } }).withMetadata({ orientation: 6 }).toBuffer();
    const davor = await sharp(mitGps).metadata();
    expect([davor.orientation, davor.exif?.includes("GeheimKamera")]).toEqual([6, true]);

    const bild = await hoch(id, mitGps);
    expect(bild).toEqual({ id: expect.any(String), breite: 1000, hoehe: 2000 });
    for (const breite of [400, 1000, 2000] as const) {
      const r = await k.hol(k.api.bildUrl(bild.id, breite).replace(/^.*(?=\/api)/, ""));
      expect(r.headers.get("content-type")).toBe("image/webp");
      expect(r.headers.get("cache-control")).toBe("private, max-age=31536000, immutable");
      const inhalt = Buffer.from(await r.arrayBuffer());
      const m = await sharp(inhalt).metadata();
      expect([m.format, m.width, m.exif, m.orientation]).toEqual(["webp", Math.min(breite, 1000), undefined, undefined]);
      expect(inhalt.includes("GeheimKamera")).toBe(false);
    }
  });
  it("glaubt weder Name noch MIME-Typ", async () => {
    await expect(hoch(id, Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"))).rejects.toMatchObject({ status: 415 });
    await expect(hoch(id, Buffer.from("%PDF-1.4"))).rejects.toMatchObject({ status: 415 });
    await expect(hoch(id, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]))).rejects.toMatchObject({ status: 415 });
    await expect(hoch(id, Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic\0\0\0\0mif1heic")]), "a.heic", "image/heic"))
      .rejects.toMatchObject({ status: 415, message: expect.stringContaining("JPEG") });
    expect((await hoch(id, await jpeg().png().toBuffer(), "text.txt", "text/plain")).breite).toBe(60); // echtes PNG, falsch benannt
  });
  it("lehnt zu große Dateien und fehlende Dateien ab", async () => {
    await expect(hoch(id, new Uint8Array(MAX_BILD_BYTES + 1))).rejects.toMatchObject({ status: 413 });
    await expect(hoch(id, new Uint8Array(MAX_BILD_BYTES + 5_000_000))).rejects.toMatchObject({ status: 413 });
    const r = await k.hol(`/api/fahrzeuge/${id}/bilder`, { method: "POST", body: new FormData() });
    expect([r.status, (await r.json()).felder]).toEqual([400, { datei: "Bitte eine Datei auswählen" }]);
  });
  it("ordnet um und löscht", async () => {
    const f = await k.api.fahrzeuge.neu(AUTO);
    const bild = await jpeg().toBuffer();
    const ids = [(await hoch(f.id, bild)).id, (await hoch(f.id, bild)).id, (await hoch(f.id, bild)).id];
    const neu = [ids[2]!, ids[0]!, ids[1]!];
    expect((await k.api.fahrzeuge.bilderOrdnen(f.id, neu)).map((b) => b.id)).toEqual(neu);
    expect((await k.api.fahrzeuge.eins(f.id)).bilder.map((b) => b.id)).toEqual(neu);
    for (const falsch of [ids.slice(1), [ids[0]!, ids[0]!, ids[1]!]]) await expect(k.api.fahrzeuge.bilderOrdnen(f.id, falsch)).rejects.toMatchObject({ status: 400 });
    await k.api.bildLoeschen(ids[2]!);
    expect((await k.api.fahrzeuge.eins(f.id)).bilder.map((b) => b.id)).toEqual([ids[0], ids[1]]);
    expect((await dateien(k.id)).some((d) => d.startsWith(ids[2]!))).toBe(false);
  });
  it(`nimmt auch gleichzeitig höchstens ${MAX_BILDER}`, async () => {
    const f = await k.api.fahrzeuge.neu(AUTO);
    await db.insert(s.bild).values(Array.from({ length: MAX_BILDER - 2 }, (_, position) => ({ fahrzeugId: f.id, position, breite: 1, hoehe: 1 })));
    const vorher = (await dateien(k.id)).length;
    const bild = await jpeg().toBuffer();
    const e = await Promise.allSettled(Array.from({ length: 6 }, () => hoch(f.id, bild)));
    expect(e.filter((x) => x.status === "fulfilled")).toHaveLength(2);
    expect(e.filter((x) => x.status === "rejected" && x.reason.status === 409)).toHaveLength(4);
    expect((await dateien(k.id)).length).toBe(vorher + 2 * 3); // abgelehnte Uploads hinterlassen nichts
  });
});

describe("Dokumente", () => {
  it("liefert als Download mit Umlauten im Namen", async () => {
    const { dokumente } = await bestand(k);
    const r = await k.hol(`/api/dokumente/${dokumente}/datei`);
    expect(r.headers.get("content-disposition")).toBe(`attachment; filename="Rechnung M_rz.pdf"; filename*=UTF-8''Rechnung%20M%C3%A4rz.pdf`);
    expect(r.headers.get("x-content-type-options")).toBe("nosniff");
    expect(r.headers.get("content-type")).toBe("application/pdf");
    expect(await r.text()).toBe(await PDF.text());
  });
  it("prüft den Inhalt und die Felder", async () => {
    const { id: fahrzeugId } = await k.api.fahrzeuge.neu(AUTO);
    await expect(k.api.dokumente.neu({ fahrzeugId, titel: "x", art: "rechnung" }, datei(Buffer.from("<html>"), "a.pdf", "application/pdf"))).rejects.toMatchObject({ status: 415 });
    await expect(k.api.dokumente.neu({ fahrzeugId, titel: "", art: "x" as never }, PDF)).rejects.toMatchObject({ status: 400, felder: { titel: "Bitte ausfüllen", art: "Bitte auswählen" } });
  });
});

describe("Konto", () => {
  const anmelden = (email: string, password: string, kopf = {}) => post("/api/auth/sign-in/email", { email, password }, kopf);

  it("meldet an, auch über die WLAN-Adresse und aus der App, aber nicht von fremden Seiten", async () => {
    const n = await konto();
    for (const kopf of [{}, { host: "192.168.178.20:3000", origin: "http://192.168.178.20:3000" }, { origin: "http://localhost:8081" }, { origin: "exp://192.168.178.20:8081" }, { origin: "oldtimergarage://" }]) {
      const r = await anmelden(n.email, PASSWORT, { ...kopf, cookie: "a=b" });
      expect([r.status, kopf]).toEqual([200, kopf]);
      expect(r.headers.getSetCookie()[0]).not.toContain("Secure"); // lokal ohne TLS
    }
    expect((await anmelden(n.email, PASSWORT, { origin: "https://boese.example", cookie: "a=b" })).status).toBe(403);
    const falsch = await anmelden(n.email, "falsch-falsch");
    expect([falsch.status, (await falsch.json()).message]).toEqual([401, "E-Mail oder Passwort ist falsch."]);
  });
  it("erlaubt nur der Expo-Browserfassung fremde Zugriffe", async () => {
    const vor = await anfrage("/api/fahrzeuge", { method: "OPTIONS", headers: { origin: "http://localhost:8081", "access-control-request-headers": "content-type" } });
    expect([vor.status, vor.headers.get("access-control-allow-origin"), vor.headers.get("access-control-allow-credentials")]).toEqual([204, "http://localhost:8081", "true"]);
    expect((await k.hol("/api/fahrzeuge", { headers: { origin: "http://localhost:8081" } })).headers.get("access-control-allow-origin")).toBe("http://localhost:8081");
    expect((await k.hol("/api/fahrzeuge", { headers: { origin: "https://boese.example" } })).headers.has("access-control-allow-origin")).toBe(false);
  });
  it("nimmt Änderungen nur von der eigenen Seite an", async () => {
    const body = JSON.stringify({ marke: "Fremd", modell: "X", kmStand: 1, kraftstoff: "benzin" });
    for (const [origin, status] of [["https://boese.example", 403], ["http://localhost:4000", 403], ["null", 403], ["http://localhost:3000", 201], ["http://localhost:8081", 201]] as const)
      expect([origin, (await k.hol("/api/fahrzeuge", { method: "POST", headers: { origin, "content-type": "text/plain" }, body })).status]).toEqual([origin, status]);
  });
  it("ändert das Passwort", async () => {
    const n = await konto();
    const r = await post("/api/auth/change-password", { currentPassword: PASSWORT, newPassword: "noch-ein-passwort" }, { cookie: n.cookie });
    expect(r.status).toBe(200);
    expect((await anmelden(n.email, PASSWORT)).status).toBe(401);
    expect((await anmelden(n.email, "noch-ein-passwort")).status).toBe(200);
  });
  it("setzt ein vergessenes Passwort über den Link im Protokoll zurück", async () => {
    const n = await konto();
    const log = console.info;
    let mail = "";
    console.info = (t: string) => { mail += t; };
    try {
      expect((await post("/api/auth/request-password-reset", { email: n.email, redirectTo: "/passwort-neu" })).status).toBe(200);
      await expect.poll(() => mail).toContain("/api/auth/reset-password/");
    } finally { console.info = log; }
    const token = mail.match(/reset-password\/([^?\s]+)/)![1];
    expect((await post("/api/auth/reset-password", { token, newPassword: "ganz-neues-passwort" })).status).toBe(200);
    expect((await n.hol("/api/fahrzeuge")).status).toBe(401); // alte Sitzungen sind beendet
    expect((await anmelden(n.email, "ganz-neues-passwort")).status).toBe(200);
  });
  it("löscht das Konto nur mit Passwort, dann mit allen Zeilen und Dateien", async () => {
    const n = await konto();
    await bestand(n);
    expect((await post("/api/auth/delete-user", {}, { cookie: n.cookie })).status).toBe(400);
    expect((await post("/api/auth/delete-user", { password: "falsch-falsch" }, { cookie: n.cookie })).status).toBe(400);
    expect(await n.api.fahrzeuge.liste()).toHaveLength(1);

    expect((await post("/api/auth/delete-user", { password: PASSWORT }, { cookie: n.cookie })).status).toBe(200);
    expect((await n.hol("/api/fahrzeuge")).status).toBe(401);
    expect(await db.select().from(s.fahrzeug).where(eq(s.fahrzeug.nutzerId, n.id))).toEqual([]);
    expect(await db.select().from(s.account).where(eq(s.account.userId, n.id))).toEqual([]);
    const { rows } = await db.execute("select (select count(*) from bild b left join fahrzeug f on f.id = b.fahrzeug_id where f.id is null)::int as n");
    expect(rows).toEqual([{ n: 0 }]);
    expect(await dateien(n.id)).toEqual([]);
  });
  it("bremst zu viele Anmeldeversuche", async () => {
    const kopf = { "x-forwarded-for": "203.0.113.7" };
    let status = 0;
    for (let i = 0; i < 101; i++) status = (await post("/api/auth/sign-in/email", { email: "kein" }, kopf)).status;
    expect(status).toBe(429);
    const n = await konto();
    const r = await anmelden(n.email, PASSWORT);
    expect([r.status, cookieAus(r).length > 0]).toEqual([200, true]); // andere Adressen sind nicht betroffen
  });
});
