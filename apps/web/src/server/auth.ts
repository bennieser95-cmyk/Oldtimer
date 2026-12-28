import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { APP_NAME } from "@oldtimer/shared";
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
      // Better Auth erlaubt das Löschen direkt nach der Anmeldung auch ohne Passwort. Hier immer nur mit.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/delete-user" && !ctx.body?.password)
          throw new APIError("BAD_REQUEST", { code: "PASSWORD_REQUIRED", message: "Bitte das Passwort eingeben." });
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
