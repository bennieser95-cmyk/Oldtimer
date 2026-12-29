import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { APP_NAME } from "@oldtimer/shared";
import { MAX_NAME } from "@oldtimer/shared/anmeldung";
import * as z from "zod";
import { sitzungMerken } from "./cache.ts";
import { db } from "./db/index.ts";
import * as schema from "./db/schema.ts";
import { mailSenden } from "./mail.ts";
import { nutzerEntfernen } from "./speicher.ts";
import { LOKAL } from "./umgebung.ts";

/** Rechner im eigenen Netz, damit iPhone und andere Geräte im WLAN sich anmelden können. */
const PRIVATES_NETZ = [
  "localhost:*", "127.0.0.1:*", "192.168.*.*:*", "10.*.*.*:*",
  ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*.*:*`),
];

const ablehnen = (code: string, message: string) => new APIError("BAD_REQUEST", { code, message });
/** Wege mit E-Mail-Adresse, Name und neuem Passwort. Anmelden prüft das Passwort nicht, sonst kämen Altkonten nicht mehr herein. */
const MIT_EMAIL = ["/sign-up/email", "/sign-in/email", "/request-password-reset"];
const NEUES_PASSWORT: Record<string, "password" | "newPassword"> = { "/sign-up/email": "password", "/change-password": "newPassword", "/reset-password": "newPassword" };

/** Eigene Regeln zu den Eingaben. Läuft vor der Prüfung von Better Auth, die Werte können also von jedem Typ sein. */
function eingabenPruefen(pfad: string, body: Record<string, unknown>) {
  // Dieselbe Prüfung wie in Better Auth, damit beide dasselbe annehmen.
  if (MIT_EMAIL.includes(pfad) && !z.email().safeParse(body.email).success)
    throw ablehnen("INVALID_EMAIL", "Bitte eine gültige E-Mail-Adresse angeben.");
  if (pfad === "/sign-up/email" || (pfad === "/update-user" && body.name !== undefined)) {
    if (typeof body.name !== "string" || !body.name.trim()) throw ablehnen("NAME_REQUIRED", "Bitte ausfüllen.");
    if (body.name.length > MAX_NAME) throw ablehnen("NAME_TOO_LONG", `Höchstens ${MAX_NAME} Zeichen.`);
  }
  const passwort = body[NEUES_PASSWORT[pfad]];
  if (typeof passwort === "string" && passwort && !passwort.trim())
    throw ablehnen("PASSWORD_BLANK", "Das Passwort darf nicht nur aus Leerzeichen bestehen.");
}

function erstellen() {
  if (!LOKAL && !process.env.BETTER_AUTH_URL) throw new Error("BETTER_AUTH_URL fehlt (öffentliche Adresse der Webseite, siehe .env.example).");
  const versuche = LOKAL ? 100 : 10;
  return betterAuth({
    appName: APP_NAME,
    // Lokal gilt die Adresse aus der Anfrage, aber nur aus dem privaten Netz. Better Auth vertraut diesen Adressen dann auch als Herkunft.
    baseURL: LOKAL
      ? { allowedHosts: PRIVATES_NETZ, protocol: "http", fallback: "http://localhost:3000" }
      : process.env.BETTER_AUTH_URL,
    trustedOrigins: ["oldtimergarage://", ...(LOKAL ? ["exp://"] : [])],
    database: drizzleAdapter(db, { provider: "pg", schema }),
    // disableOriginCheck ausdrücklich: Better Auth schaltet die Prüfung sonst in Tests still ab.
    advanced: { useSecureCookies: !LOKAL, disableOriginCheck: false },
    emailAndPassword: {
      enabled: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) =>
        mailSenden({ an: user.email, betreff: "Passwort zurücksetzen", text: `Hallo ${user.name},\nhier kannst du ein neues Passwort setzen (1 Stunde gültig):\n${url}` }),
    },
    user: { deleteUser: { enabled: true, afterDelete: (user) => nutzerEntfernen(user.id) } },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        eingabenPruefen(ctx.path, ctx.body ?? {});
        // Better Auth erlaubt das Löschen direkt nach der Anmeldung auch ohne Passwort. Hier immer nur mit.
        if (ctx.path === "/delete-user" && !ctx.body?.password)
          throw ablehnen("PASSWORD_REQUIRED", "Bitte das Passwort eingeben.");
      }),
    },
    // In der Datenbank, damit die Grenze auch mit mehreren Servern gilt.
    rateLimit: {
      enabled: true, storage: "database", window: 60, max: 300,
      customRules: {
        "/sign-in/email": { window: 60, max: versuche },
        "/sign-up/email": { window: 60, max: versuche },
        "/change-password": { window: 60, max: versuche },
        "/delete-user": { window: 60, max: versuche },
        "/request-password-reset": { window: 60, max: versuche },
        "/get-session": false,
      },
    },
    plugins: [expo()],
  });
}

// Erst beim ersten Zugriff: `next build` lädt diese Datei ohne die Einstellungen des Servers.
let instanz: ReturnType<typeof erstellen> | undefined;
export const auth = () => (instanz ??= erstellen());

/** Angemeldeter Nutzer oder null. Auch für Serverseiten: `await sitzung(await headers())`. */
export async function sitzung(headers: Headers) {
  // disableRefresh: Nur /api/auth/get-session kann das verlängerte Cookie auch mitschicken.
  return sitzungMerken(headers.get("cookie"), async () => (await auth().api.getSession({ headers, query: { disableRefresh: true } }))?.user ?? null);
}
