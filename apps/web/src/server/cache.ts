/**
 * Cache im Arbeitsspeicher dieses Servers. Die echten Daten liegen immer in Datenbank und Ablage.
 * Jede Änderung über diesen Server leert ihn sofort.
 * shortcut: gilt nur je Prozess. Ein zweiter Server sieht Änderungen bis zu FRIST später; ab mehreren Servern Redis oder Valkey nehmen.
 */
const FRIST = 60_000;
const MAX_NUTZER = 1000, MAX_ANTWORTEN = 100, MAX_ZEICHEN = 500_000, MAX_BILDBYTES = 200 * 1024 * 1024;
/** Im Entwicklungsserver aus: Er läuft oft neben einem zweiten Server auf derselben Datenbank. */
const an = () => process.env.NODE_ENV !== "development";

type Eintrag<T> = { wert: T; bis: number };
type Fach<T> = Map<string, Eintrag<T>>;
// Next bündelt Seiten und Routen getrennt; nur über globalThis teilen sie sich einen Cache.
const g = globalThis as { oldtimerCache?: { sitzungen: Fach<unknown>; daten: Map<string, Fach<string>>; bilder: Map<string, Buffer>; bytes: number } };
const c = (g.oldtimerCache ??= { sitzungen: new Map(), daten: new Map(), bilder: new Map(), bytes: 0 });

/**
 * Das Fach wird vor dem Laden gemerkt. Leert eine Änderung den Cache währenddessen, landet die alte
 * Antwort nur im weggeworfenen Fach.
 */
async function merken<T>(fach: Fach<T>, max: number, schluessel: string, laden: () => Promise<T | null>): Promise<T | null> {
  const da = fach.get(schluessel);
  if (da && da.bis > Date.now()) return da.wert;
  const bis = Date.now() + FRIST;
  const wert = await laden();
  fach.delete(schluessel);
  if (wert !== null) {
    if (fach.size >= max) fach.delete(fach.keys().next().value!);
    fach.set(schluessel, { wert, bis });
  }
  return wert;
}

/** Schlüssel ist der ganze Cookie-Kopf samt Signatur. „Nicht angemeldet“ wird nicht gemerkt. */
export const sitzungMerken = <T>(cookie: string | null, laden: () => Promise<T | null>) =>
  an() && cookie ? merken(c.sitzungen as Fach<T>, MAX_NUTZER, cookie, laden) : laden();
export const sitzungenVergessen = () => { c.sitzungen = new Map(); };

/** Merkt erfolgreiche JSON-Antworten je Nutzer und Adresse. Dateien laufen durch. */
export async function antwortMerken(nutzerId: string, adresse: string, laden: () => Promise<Response>): Promise<Response> {
  if (!an()) return laden();
  let fach = c.daten.get(nutzerId);
  if (!fach) {
    if (c.daten.size >= MAX_NUTZER) c.daten.delete(c.daten.keys().next().value!);
    c.daten.set(nutzerId, (fach = new Map()));
  }
  let andere: Response | undefined;
  const text = await merken(fach, MAX_ANTWORTEN, adresse, async () => {
    const r = await laden();
    if (r.status === 200 && r.headers.get("content-type")?.startsWith("application/json")) {
      const t = await r.clone().text();
      if (t.length <= MAX_ZEICHEN) return t;
    }
    andere = r;
    return null;
  });
  return andere ?? new Response(text, { headers: { "content-type": "application/json", "cache-control": "private, no-store" } });
}
export const datenVergessen = (nutzerId: string) => { c.daten.delete(nutzerId); };
/** Nach dem Löschen eines Kontos. */
export function nutzerVergessen(nutzerId: string) {
  datenVergessen(nutzerId);
  for (const k of [...c.bilder.keys()]) if (k.startsWith(`${nutzerId}/`)) bildVergessen(k);
}

/** Fahrzeugfotos. Der Schlüssel beginnt mit der ID des Besitzers. Das am längsten nicht Gebrauchte fällt heraus. */
export function bildHolen(schluessel: string): Buffer | undefined {
  const b = c.bilder.get(schluessel);
  if (b) {
    c.bilder.delete(schluessel);
    c.bilder.set(schluessel, b);
  }
  return b;
}
export function bildVergessen(schluessel: string) {
  c.bytes -= c.bilder.get(schluessel)?.byteLength ?? 0;
  c.bilder.delete(schluessel);
}
export function bildMerken(schluessel: string, inhalt: Buffer) {
  bildVergessen(schluessel);
  c.bilder.set(schluessel, inhalt);
  c.bytes += inhalt.byteLength;
  for (const alt of c.bilder.keys()) {
    if (c.bytes <= MAX_BILDBYTES) break;
    bildVergessen(alt);
  }
}
