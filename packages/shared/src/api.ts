import type {
  Aufgabe, AufgabeEingabe, Bild, Dokument, DokumentEingabe, Fahrzeug, FahrzeugEingabe,
  Kosten, KostenEingabe, Tankung, TankungEingabe, Termin, TerminEingabe,
} from "./schema.ts";

import type { Beleg } from "./beleg.ts";
import type { Stufe, Stufenaktion } from "./stufen.ts";

export class ApiFehler extends Error {
  status: number;
  /** Meldung je Formularfeld, wenn der Server die Eingabe abgelehnt hat. */
  felder: Record<string, string>;
  constructor(status: number, meldung: string, felder: Record<string, string> = {}) {
    super(meldung);
    this.status = status;
    this.felder = felder;
  }
}

/** So lange wartet eine Anfrage auf den Server, in Millisekunden. „lang“ gilt für Uploads, Export und Fahrzeugmappe. */
export const FRIST = { normal: 15_000, lang: 120_000 };

/**
 * Bricht nach `ms` ab und wirft einen ApiFehler. Status 408, damit React Query nicht von selbst wiederholt:
 * Sonst käme die Meldung erst nach der dritten Wartezeit.
 */
export async function mitFrist<T>(ms: number, tun: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const abbruch = new AbortController();
  let uhr: ReturnType<typeof setTimeout> | undefined;
  const ablauf = new Promise<never>((_, fehler) => {
    uhr = setTimeout(() => {
      fehler(new ApiFehler(408, "Der Server antwortet nicht. Bitte erneut versuchen."));
      abbruch.abort();
    }, ms);
  });
  try {
    return await Promise.race([tun(abbruch.signal), ablauf]);
  } finally {
    clearTimeout(uhr);
  }
}

/** Web: File. App: Objekt mit bytes(), denn das fetch von Expo lehnt { uri, name, type } ab. */
export type Datei = Blob | { name: string; type: string; bytes: () => Promise<Uint8Array> };
type Optionen = { basis?: string; kopf?: () => Record<string, string>; credentials?: RequestCredentials };
export type Ohne<T> = Partial<Omit<T, "fahrzeugId">>;

export function apiErstellen({ basis = "", kopf = () => ({}), credentials = "include" }: Optionen = {}) {
  async function ruf<T>(methode: string, pfad: string, body?: unknown): Promise<T> {
    const formular = typeof FormData !== "undefined" && body instanceof FormData;
    // Zahlfelder melden Unlesbares als NaN. JSON würde daraus null machen und den Wert still löschen.
    if (body && typeof body === "object" && !formular) {
      const kaputt = Object.entries(body).filter(([, w]) => Number.isNaN(w)).map(([feld]) => [feld, "Bitte eine Zahl angeben"]);
      if (kaputt.length) throw new ApiFehler(400, "Bitte die markierten Felder prüfen.", Object.fromEntries(kaputt));
    }
    return mitFrist(formular ? FRIST.lang : FRIST.normal, (signal) => holen<T>(methode, pfad, body, formular, signal));
  }
  async function holen<T>(methode: string, pfad: string, body: unknown, formular: boolean, signal: AbortSignal): Promise<T> {
    let r: Response;
    try {
      r = await fetch(basis + pfad, {
        method: methode, credentials, signal,
        headers: { ...kopf(), ...(body !== undefined && !formular ? { "content-type": "application/json" } : {}) },
        body: body === undefined ? undefined : formular ? (body as FormData) : JSON.stringify(body),
      });
    } catch {
      throw new ApiFehler(0, "Keine Verbindung zum Server. Bitte Internetverbindung prüfen.");
    }
    if (r.status === 204) return undefined as T;
    const daten = await r.json().catch(() => null);
    if (!r.ok) throw new ApiFehler(r.status, daten?.fehler ?? "Das hat nicht geklappt. Bitte noch einmal versuchen.", daten?.felder);
    return daten as T;
  }
  const eintrag = <T, E>(name: string) => ({
    liste: (fahrzeugId?: string) => ruf<T[]>("GET", `/api/${name}${fahrzeugId ? `?fahrzeugId=${fahrzeugId}` : ""}`),
    neu: (e: E) => ruf<T>("POST", `/api/${name}`, e),
    aendern: (id: string, e: Ohne<E>) => ruf<T>("PATCH", `/api/${name}/${id}`, e),
    loeschen: (id: string) => ruf<void>("DELETE", `/api/${name}/${id}`),
  });
  const mitDatei = (datei: Datei, felder: Record<string, string> = {}) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(felder)) f.append(k, v);
    f.append("datei", datei as Blob);
    return f;
  };
  const dokumente = eintrag<Dokument, DokumentEingabe>("dokumente");
  return {
    basis, kopf,
    fahrzeuge: {
      liste: () => ruf<Fahrzeug[]>("GET", "/api/fahrzeuge"),
      eins: (id: string) => ruf<Fahrzeug>("GET", `/api/fahrzeuge/${id}`),
      neu: (e: FahrzeugEingabe) => ruf<Fahrzeug>("POST", "/api/fahrzeuge", e),
      aendern: (id: string, e: Partial<FahrzeugEingabe>) => ruf<Fahrzeug>("PATCH", `/api/fahrzeuge/${id}`, e),
      loeschen: (id: string) => ruf<void>("DELETE", `/api/fahrzeuge/${id}`),
      bildHochladen: (id: string, datei: Datei) => ruf<Bild>("POST", `/api/fahrzeuge/${id}/bilder`, mitDatei(datei)),
      /** Vollständige Liste der Bild-IDs in neuer Reihenfolge, das erste wird Titelbild. */
      bilderOrdnen: (id: string, ids: string[]) => ruf<Bild[]>("PUT", `/api/fahrzeuge/${id}/bilder`, { ids }),
    },
    bildLoeschen: (id: string) => ruf<void>("DELETE", `/api/bilder/${id}`),
    /** Der Server liefert WebP in dieser Breite. */
    bildUrl: (id: string, breite: 400 | 1000 | 2000) => `${basis}/api/bilder/${id}?b=${breite}`,
    dokumentUrl: (id: string) => `${basis}/api/dokumente/${id}/datei`,
    /** ZIP mit allen eigenen Daten, in jeder Stufe. */
    exportUrl: () => `${basis}/api/export`,
    stufe: () => ruf<Stufe>("GET", "/api/stufe"),
    stufeAendern: (aktion: Stufenaktion) => ruf<Stufe>("POST", "/api/stufe", { aktion }),
    /** Liest einen Beleg aus. Gespeichert wird dabei nichts. */
    belegLesen: (datei: Datei) => ruf<Beleg>("POST", "/api/belege", mitDatei(datei)),
    mappeUrl: (fahrzeugId: string) => `${basis}/api/fahrzeuge/${fahrzeugId}/mappe`,
    aufgaben: eintrag<Aufgabe, AufgabeEingabe>("aufgaben"),
    tankungen: eintrag<Tankung, TankungEingabe>("tankungen"),
    termine: eintrag<Termin, TerminEingabe>("termine"),
    kosten: eintrag<Kosten, KostenEingabe>("kosten"),
    dokumente: { ...dokumente, neu: (e: DokumentEingabe, datei: Datei) => ruf<Dokument>("POST", "/api/dokumente", mitDatei(datei, e)) },
  };
}
export type Api = ReturnType<typeof apiErstellen>;
