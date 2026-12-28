import { auth } from "@/server/auth.ts";
import { sitzungenVergessen } from "@/server/cache.ts";
import { mitCors } from "@/server/http.ts";

export { OPTIONS } from "@/server/http.ts";

/** Better Auth antwortet englisch. Die Codes bleiben gleich, nur die Meldung wird deutsch. */
const DEUTSCH: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-Mail oder Passwort ist falsch.",
  INVALID_PASSWORD: "Das Passwort ist falsch.",
  INVALID_EMAIL: "Bitte eine gültige E-Mail-Adresse angeben.",
  PASSWORD_TOO_SHORT: "Das Passwort braucht mindestens 8 Zeichen.",
  PASSWORD_TOO_LONG: "Das Passwort darf höchstens 128 Zeichen haben.",
  USER_ALREADY_EXISTS: "Zu dieser E-Mail-Adresse gibt es schon ein Konto.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Zu dieser E-Mail-Adresse gibt es schon ein Konto.",
  INVALID_TOKEN: "Der Link ist ungültig oder abgelaufen.",
  SESSION_EXPIRED: "Bitte neu anmelden.",
  UNAUTHORIZED: "Bitte anmelden.",
  VALIDATION_ERROR: "Bitte die Eingaben prüfen.",
};

async function bearbeiten(req: Request) {
  const r = await auth().handler(req);
  // Abmelden, Passwort ändern und Konto löschen wirken sofort.
  if (req.method !== "GET") sitzungenVergessen();
  if (r.status < 400 || !r.headers.get("content-type")?.includes("json")) return mitCors(req, r);
  const daten = await r.clone().json().catch(() => null);
  const message = r.status === 429 ? "Zu viele Versuche. Bitte kurz warten." : (DEUTSCH[daten?.code] ?? daten?.message);
  return mitCors(req, Response.json({ ...daten, message }, { status: r.status, headers: r.headers }));
}
export { bearbeiten as GET, bearbeiten as POST };
