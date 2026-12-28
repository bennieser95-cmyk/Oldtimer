import { createReadStream } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import type { ReadableStream } from "node:stream/web";
import { bildVergessen, nutzerVergessen } from "./cache.ts";

/**
 * Ablage für Bilder und Dokumente: Supabase Storage, wenn SUPABASE_URL und SUPABASE_SECRET_KEY gesetzt sind, sonst ein Ordner.
 * Schlüssel haben die Form „<nutzerId>/<id>…“ und entstehen nur aus IDs der Datenbank, nie aus Eingaben.
 */
const ordner = () => process.env.DATEIEN_ORDNER ?? path.join(process.cwd(), ".data", "dateien");
const BEHAELTER = "dateien";

function pruefen(schluessel: string) {
  if (!/^[A-Za-z0-9-]+(\/[A-Za-z0-9-]+(\.webp)?)?$/.test(schluessel)) throw new Error(`Ungültiger Schlüssel: ${schluessel}`);
  return schluessel;
}
const pfad = (schluessel: string) => path.join(/* turbopackIgnore: true */ ordner(), pruefen(schluessel));

/** Nur eine der beiden Angaben ist ein Fehler: Sonst landeten Dateien unbemerkt im Ordner. */
function supabase() {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: geheim } = process.env;
  if (!url && !geheim) return null;
  if (!url || !geheim) throw new Error("SUPABASE_URL und SUPABASE_SECRET_KEY müssen beide gesetzt sein.");
  return { url: `${url.replace(/\/+$/, "")}/storage/v1`, geheim };
}

/** Der geheime Schlüssel umgeht alle Regeln von Supabase und bleibt auf dem Server. Den Besitz prüfen die Routen. */
async function anfrage(s: NonNullable<ReturnType<typeof supabase>>, method: string, wohin: string, inhalt?: Uint8Array | object) {
  const roh = inhalt instanceof Uint8Array;
  const r = await fetch(`${s.url}/${wohin}`, {
    method,
    headers: { apikey: s.geheim, authorization: `Bearer ${s.geheim}`, ...(inhalt && { "content-type": roh ? "application/octet-stream" : "application/json" }), ...(roh && { "x-upsert": "true" }) },
    body: roh ? new Uint8Array(inhalt) : inhalt && JSON.stringify(inhalt),
    signal: AbortSignal.timeout(120_000),
  });
  if (!r.ok) throw new Error(`Supabase Storage ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r;
}
const holen = (s: NonNullable<ReturnType<typeof supabase>>, schluessel: string) => anfrage(s, "GET", `object/authenticated/${BEHAELTER}/${pruefen(schluessel)}`);

/** Legt den nicht öffentlichen Behälter an, falls er fehlt. Läuft mit den Migrationen. */
export async function behaelterAnlegen() {
  const s = supabase();
  if (!s) return;
  const da = (await (await anfrage(s, "GET", "bucket")).json()) as { id: string; public: boolean }[];
  const b = da.find((b) => b.id === BEHAELTER);
  if (b?.public) throw new Error(`Der Behälter „${BEHAELTER}“ ist bei Supabase öffentlich. Bitte auf privat stellen.`);
  if (!b) await anfrage(s, "POST", "bucket", { id: BEHAELTER, name: BEHAELTER, public: false });
}

export async function speichern(schluessel: string, inhalt: Uint8Array) {
  const s = supabase();
  if (s) return void (await anfrage(s, "POST", `object/${BEHAELTER}/${pruefen(schluessel)}`, inhalt));
  const ziel = pfad(schluessel);
  await mkdir(path.dirname(ziel), { recursive: true });
  await writeFile(ziel, inhalt);
}
export async function lesen(schluessel: string): Promise<Buffer> {
  const s = supabase();
  return s ? Buffer.from(await (await holen(s, schluessel)).arrayBuffer()) : readFile(pfad(schluessel));
}
/** Wer den Strom benutzt, muss auf „error“ hören. */
export async function lesestrom(schluessel: string): Promise<Readable> {
  const s = supabase();
  return s ? Readable.fromWeb((await holen(s, schluessel)).body as ReadableStream) : createReadStream(pfad(schluessel));
}
/** Schlüssel aller Dateien eines Nutzers. */
export async function schluesselListe(nutzerId: string): Promise<Set<string>> {
  const s = supabase();
  const namen: string[] = [];
  if (!s) namen.push(...await readdir(pfad(nutzerId)).catch((e) => { if (e.code === "ENOENT") return []; throw e; }));
  else for (let seite: { name: string }[] = [{ name: "" }]; seite.length;) {
    seite = (await (await anfrage(s, "POST", `object/list/${BEHAELTER}`, { prefix: `${pruefen(nutzerId)}/`, limit: 1000, offset: namen.length, sortBy: { column: "name", order: "asc" } })).json()) as { name: string }[];
    namen.push(...seite.map((d) => d.name));
  }
  return new Set(namen.map((n) => `${nutzerId}/${n}`));
}

/** Läuft nach dem Löschen in der Datenbank. Eine übrig gebliebene Datei ist nicht mehr abrufbar, also kein Fehler für den Nutzer. */
export async function entfernen(schluessel: string[]) {
  schluessel.forEach(bildVergessen);
  try {
    const s = supabase();
    if (!s) return void (await Promise.all(schluessel.map((k) => rm(pfad(k), { force: true }))));
    // Höchstens 1000 je Aufruf.
    for (let i = 0; i < schluessel.length; i += 1000) await anfrage(s, "DELETE", `object/${BEHAELTER}`, { prefixes: schluessel.slice(i, i + 1000).map(pruefen) });
  } catch (e) {
    console.error("Datei nicht gelöscht:", e);
  }
}
export async function nutzerEntfernen(nutzerId: string) {
  nutzerVergessen(nutzerId);
  try {
    if (supabase()) await entfernen([...await schluesselListe(nutzerId)]);
    else await rm(pfad(nutzerId), { recursive: true, force: true, maxRetries: 3 });
  } catch (e) {
    console.error("Dateien des Nutzers nicht gelöscht:", e);
  }
}

export const BREITEN = [400, 1000, 2000] as const;
export const bildSchluessel = (nutzerId: string, id: string, breite: number) => `${nutzerId}/${id}-${breite}.webp`;
export const bildSchluesselAlle = (nutzerId: string, id: string) => BREITEN.map((b) => bildSchluessel(nutzerId, id, b));
export const dokumentSchluessel = (nutzerId: string, id: string) => `${nutzerId}/${id}`;
