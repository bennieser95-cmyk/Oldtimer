import { apiErstellen, type FahrzeugEingabe } from "@oldtimer/shared";
import sharp from "sharp";
import { db } from "@/server/db/index.ts";
import { stufe } from "@/server/db/schema.ts";

type Behandler = (req: Request, kontext: { params: Promise<Record<string, string | string[]>> }) => Promise<Response>;
const module = (import.meta as unknown as { glob: (m: string, o: object) => Record<string, Record<string, Behandler>> })
  .glob("../../src/app/api/**/route.ts", { eager: true });

/** Alle Routen, wie Next sie zuordnet: feste Namen vor Platzhaltern. */
export const ROUTEN = Object.entries(module).map(([datei, modul]) => {
  const pfad = datei.replace(/^.*\/app/, "").replace("/route.ts", "");
  return { pfad, modul, methoden: Object.keys(modul).filter((m) => m !== "OPTIONS"), platzhalter: pfad.match(/\[/g)?.length ?? 0 };
}).sort((a, b) => a.platzhalter - b.platzhalter);

const BASIS = "http://localhost:3000";
export async function anfrage(pfad: string, init: RequestInit = {}): Promise<Response> {
  const req = new Request(BASIS + pfad, init);
  const { pathname } = new URL(req.url);
  for (const { pfad: muster, modul } of ROUTEN) {
    const m = pathname.match(new RegExp(`^${muster.replace(/\[\.\.\.(\w+)\]/g, "(?<$1>.+)").replace(/\[(\w+)\]/g, "(?<$1>[^/]+)")}$`));
    if (!m) continue;
    const tun = modul[req.method];
    return tun ? tun(req, { params: Promise.resolve({ ...m.groups }) }) : new Response(null, { status: 405 });
  }
  return new Response(null, { status: 404 });
}
// Der echte Client aus packages/shared spricht so direkt mit den Routen: Das prüft den Vertrag gleich mit.
globalThis.fetch = ((ziel: string, init?: RequestInit) => anfrage(ziel.replace(BASIS, ""), init)) as typeof fetch;

let nr = 0;
export const PASSWORT = "ein-langes-passwort";
export const post = (pfad: string, body: unknown, kopf: Record<string, string> = {}) =>
  anfrage(pfad, { method: "POST", headers: { "content-type": "application/json", origin: BASIS, ...kopf }, body: JSON.stringify(body) });

export const cookieAus = (r: Response) => r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

/** Neues Konto mit eigenem API-Client. Ohne `kostenlos` hat es den Einmalkauf, darf also mehrere Fahrzeuge. */
export async function konto(name = "Test", { kostenlos = false } = {}) {
  const email = `test${++nr}-${process.pid}@example.org`;
  const r = await post("/api/auth/sign-up/email", { email, password: PASSWORT, name });
  if (!r.ok) throw new Error(`Registrieren: ${r.status} ${await r.text()}`);
  const cookie = cookieAus(r);
  const { user } = (await r.json()) as { user: { id: string } };
  if (!kostenlos) await db.insert(stufe).values({ nutzerId: user.id, einmalAm: new Date() });
  return { id: user.id, email, cookie, api: apiErstellen({ basis: BASIS, kopf: () => ({ cookie }) }), hol: (pfad: string, init: RequestInit = {}) => anfrage(pfad, { ...init, headers: { cookie, ...init.headers } }) };
}
export type Konto = Awaited<ReturnType<typeof konto>>;

export const AUTO: FahrzeugEingabe = { marke: "Škoda", modell: "Größe äöüß", kmStand: 1000, kraftstoff: "benzin", tankstandPct: 10 };

export const jpeg = (breite = 60, hoehe = 40) => sharp({ create: { width: breite, height: hoehe, channels: 3, background: "#a33" } }).jpeg();
export const datei = (inhalt: Uint8Array, name: string, type: string) => new File([new Uint8Array(inhalt)], name, { type });
export const PDF = datei(Buffer.from("%PDF-1.4\n%%EOF"), "Rechnung März.pdf", "application/pdf");

/** Fahrzeug mit je einem Eintrag jeder Art. */
export async function bestand({ api }: Konto) {
  const fahrzeug = await api.fahrzeuge.neu(AUTO);
  const fahrzeugId = fahrzeug.id;
  return {
    fahrzeuge: fahrzeug.id,
    bilder: (await api.fahrzeuge.bildHochladen(fahrzeugId, datei(await jpeg().toBuffer(), "a.jpg", "image/jpeg"))).id,
    aufgaben: (await api.aufgaben.neu({ fahrzeugId, titel: "Öl", bereich: "motor", prioritaet: "hoch" })).id,
    tankungen: (await api.tankungen.neu({ fahrzeugId, datum: "2026-05-01", kmStand: 900, liter: 40.5, betragCent: 7000, vollgetankt: false })).id,
    termine: (await api.termine.neu({ fahrzeugId, titel: "HU", art: "hu", datum: "2026-06-01", erledigt: false })).id,
    kosten: (await api.kosten.neu({ fahrzeugId, datum: "2026-05-02", kategorie: "teile", betragCent: 100, beschreibung: "Birne" })).id,
    dokumente: (await api.dokumente.neu({ fahrzeugId, titel: "Schein", art: "rechnung" }, PDF)).id,
  };
}
export type Bestand = Awaited<ReturnType<typeof bestand>>;
