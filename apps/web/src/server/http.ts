import { z } from "zod";
import { sitzung } from "./auth.ts";
import { antwortMerken, datenVergessen } from "./cache.ts";
import { LOKAL } from "./umgebung.ts";

export class Fehler extends Error {
  status: number;
  felder: Record<string, string>;
  constructor(status: number, meldung: string, felder: Record<string, string> = {}) {
    super(meldung);
    this.status = status;
    this.felder = felder;
  }
}
export const nichtGefunden = () => new Fehler(404, "Nicht gefunden.");

export const json = (daten: unknown, status = 200) =>
  Response.json(daten, { status, headers: { "cache-control": "private, no-store" } });
export const leer = () => new Response(null, { status: 204 });

function alsAntwort(e: unknown): Response {
  if (e instanceof Fehler) return json({ fehler: e.message, felder: e.felder }, e.status);
  // Drizzle verpackt den Datenbankfehler in `cause`.
  const code = String((e as { cause?: { code?: unknown } })?.cause?.code ?? "");
  if (code === "23503") return alsAntwort(nichtGefunden()); // Fahrzeug oder Konto wurde gerade gelöscht
  if (code.startsWith("22")) return json({ fehler: "Bitte die Eingaben prüfen.", felder: {} }, 400); // Wert, den Postgres nicht kennt, z. B. Jahr 0
  console.error(e);
  return json({ fehler: "Das hat nicht geklappt. Bitte noch einmal versuchen.", felder: {} }, 500);
}

const EXPO_BROWSER = "http://localhost:8081";
/** Nur lokal darf die Browserfassung der App (anderer Port) die Schnittstelle nutzen. */
export function mitCors(req: Request, r: Response): Response {
  if (!LOKAL || req.headers.get("origin") !== EXPO_BROWSER) return r;
  const kopf = new Headers(r.headers);
  kopf.set("access-control-allow-origin", EXPO_BROWSER);
  kopf.set("access-control-allow-credentials", "true");
  kopf.append("vary", "origin");
  if (req.method === "OPTIONS") {
    kopf.set("access-control-allow-methods", "GET, POST, PUT, PATCH, DELETE");
    kopf.set("access-control-allow-headers", req.headers.get("access-control-request-headers") ?? "content-type");
    kopf.set("access-control-max-age", "600");
  }
  return new Response(r.body, { status: r.status, headers: kopf });
}
/** Jede route.ts exportiert dies mit: Vorabfrage des Browsers. */
export const OPTIONS = (req: Request) => mitCors(req, leer());

/**
 * Schreiben darf nur die eigene Seite. SameSite=Lax hält andere Ports und Subdomains nicht ab.
 * Ohne Origin kommt die Anfrage nicht aus einem Browser, sondern z. B. aus der App.
 */
function fremdeHerkunft(req: Request) {
  const herkunft = req.headers.get("origin");
  if (!herkunft || req.method === "GET" || req.method === "HEAD" || (LOKAL && herkunft === EXPO_BROWSER)) return false;
  const eigene = LOKAL ? (req.headers.get("host") ?? new URL(req.url).host) : new URL(process.env.BETTER_AUTH_URL!).host;
  return !URL.canParse(herkunft) || new URL(herkunft).host !== eigene;
}

/** Hülle für alle Routen: Anmeldung prüfen, Fehler einheitlich melden, CORS. */
export function route<P extends Record<string, string> = Record<never, string>>(
  tun: (a: { req: Request; nutzerId: string; p: P }) => Promise<Response>,
) {
  return async (req: Request, kontext: { params: Promise<P> }) => {
    try {
      if (fremdeHerkunft(req)) throw new Fehler(403, "Diese Anfrage kommt von einer fremden Seite.");
      const nutzer = await sitzung(req.headers);
      if (!nutzer) throw new Fehler(401, "Bitte anmelden.");
      const p = await kontext.params;
      const antwort = () => tun({ req, nutzerId: nutzer.id, p });
      if (req.method === "GET") {
        const { pathname, search } = new URL(req.url);
        return mitCors(req, await antwortMerken(nutzer.id, pathname + search, antwort));
      }
      // Auch nach einem Fehler: Ein Teil kann schon gespeichert sein.
      try {
        return mitCors(req, await antwort());
      } finally {
        datenVergessen(nutzer.id);
      }
    } catch (e) {
      return mitCors(req, alsAntwort(e));
    }
  };
}

/** IDs aus Adresse und Abfrage. Alles, was keine ID sein kann, gibt es nicht. */
export function id(wert: string): string {
  if (!z.uuid().safeParse(wert).success) throw nichtGefunden();
  return wert;
}

export function pruefen<S extends z.ZodType>(schema: S, wert: unknown): z.output<S> {
  const e = schema.safeParse(wert, {
    // Nur für Regeln ohne eigenen Text im Schema.
    error: (i) => (i.input == null ? "Bitte ausfüllen" : i.code === "invalid_value" ? "Bitte auswählen" : "Ungültige Eingabe"),
  });
  if (e.success) return e.data;
  const felder: Record<string, string> = {};
  for (const i of e.error.issues) if (i.path.length) felder[String(i.path[0])] ??= i.message;
  throw new Fehler(400, "Bitte die Eingaben prüfen.", felder);
}

/** Bricht beim Überschreiten der Grenze ab, statt erst alles in den Speicher zu laden. */
function begrenzt(req: Request, max: number, zuGross: Fehler): Response {
  let bytes = 0;
  const zaehler = new TransformStream<Uint8Array, Uint8Array>({
    transform(stueck, c) {
      bytes += stueck.byteLength;
      if (bytes > max) c.error(zuGross);
      else c.enqueue(stueck);
    },
  });
  return new Response(req.body?.pipeThrough(zaehler), { headers: { "content-type": req.headers.get("content-type") ?? "" } });
}

export async function jsonLesen(req: Request): Promise<unknown> {
  try {
    return await begrenzt(req, 100_000, new Fehler(413, "Die Eingabe ist zu lang.")).json();
  } catch (e) {
    throw e instanceof Fehler ? e : new Fehler(400, "Die Anfrage ist ungültig.");
  }
}

/** Liest ein Formular mit dem Feld „datei“. */
export async function dateiLesen(req: Request, max: number) {
  const meldung = `Die Datei ist zu groß. Höchstens ${max / 1024 / 1024} MB.`;
  const zuGross = new Fehler(413, meldung, { datei: meldung });
  let form: FormData;
  try {
    form = await begrenzt(req, max + 100_000, zuGross).formData();
  } catch (e) {
    // Der Fehler aus dem Datenstrom kommt je nach Node-Fassung verpackt an.
    const f = [e, (e as Error)?.cause].find((x) => x instanceof Fehler);
    throw f ?? new Fehler(400, "Der Upload ist unvollständig oder ungültig.");
  }
  const datei = form.get("datei");
  if (!(datei instanceof File) || !datei.size) throw new Fehler(400, "Bitte eine Datei auswählen.", { datei: "Bitte eine Datei auswählen" });
  if (datei.size > max) throw zuGross;
  form.delete("datei");
  return { inhalt: Buffer.from(await datei.arrayBuffer()), name: datei.name, felder: Object.fromEntries(form) };
}
