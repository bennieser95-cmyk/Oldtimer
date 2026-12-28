import { ApiFehler } from "./api.ts";

const TEXTE: Record<string, [feld: string, text: string]> = {
  INVALID_EMAIL: ["email", "Bitte eine gültige E-Mail-Adresse angeben."],
  USER_ALREADY_EXISTS: ["email", "Für diese E-Mail-Adresse gibt es schon ein Konto."],
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: ["email", "Für diese E-Mail-Adresse gibt es schon ein Konto."],
  PASSWORD_TOO_SHORT: ["passwort", "Das Passwort braucht mindestens 8 Zeichen."],
  PASSWORD_TOO_LONG: ["passwort", "Das Passwort ist zu lang."],
  INVALID_PASSWORD: ["passwort", "Das Passwort stimmt nicht."],
  INVALID_EMAIL_OR_PASSWORD: ["", "E-Mail-Adresse oder Passwort stimmt nicht."],
  INVALID_TOKEN: ["", "Der Link ist abgelaufen. Bitte einen neuen anfordern."],
};

type Antwort<T> = { data: T | null; error: { status: number; code?: string } | null };

/** Leere Pflichtfelder sofort melden. Alles Weitere prüft der Server. */
export function ausgefuellt(werte: Record<string, string>) {
  const leer = Object.entries(werte).filter(([, w]) => !w.trim()).map(([feld]) => [feld, "Bitte ausfüllen."]);
  if (leer.length) throw new ApiFehler(400, "Bitte die markierten Felder prüfen.", Object.fromEntries(leer));
}

/** Macht aus einer Antwort von Better Auth einen ApiFehler mit deutscher Meldung am richtigen Feld. */
export async function pruefen<T>(aufruf: Promise<Antwort<T>>): Promise<T | null> {
  const { data, error } = await aufruf.catch((): Antwort<T> => ({ data: null, error: { status: 0 } }));
  if (!error) return data;
  if (error.status === 429) throw new ApiFehler(429, "Zu viele Versuche. Bitte kurz warten.");
  if (!error.status) throw new ApiFehler(0, "Keine Verbindung zum Server. Bitte Internetverbindung prüfen.");
  const [feld, text] = TEXTE[error.code ?? ""] ?? ["", "Das hat nicht geklappt. Bitte noch einmal versuchen."];
  throw new ApiFehler(error.status, text, feld ? { [feld]: text } : {});
}
