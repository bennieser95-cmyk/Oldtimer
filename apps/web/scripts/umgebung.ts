import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync } from "node:fs";
import path from "node:path";
import { datenbankStarten, lokaleUrl } from "./datenbank.ts";

const PORT_DB = 54329;
process.chdir(path.resolve(import.meta.dirname, ".."));
for (const datei of [".env.local", ".env"]) if (existsSync(datei)) process.loadEnvFile(datei);

/** Zeigt DATABASE_URL auf eine andere Datenbank, startet hier keine lokale. */
export const FREMD = !!process.env.DATABASE_URL && process.env.DATABASE_URL !== lokaleUrl(PORT_DB);

/** Startet die lokale Datenbank und setzt alles, was die Server-Module aus src/server brauchen. */
export async function lokalVorbereiten() {
  process.env.LOKALBETRIEB ??= "1";
  process.env.KAUF_SIMULIERT ??= "1";
  if (!process.env.BETTER_AUTH_SECRET) {
    process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("base64url");
    appendFileSync(".env.local", `\n# Automatisch erzeugt. Neuer Wert meldet alle ab.\nBETTER_AUTH_SECRET=${process.env.BETTER_AUTH_SECRET}\n`);
  }
  const datenbank = await datenbankStarten(path.resolve(".data/postgres"), PORT_DB);
  process.env.DATABASE_URL = datenbank.url;
  return datenbank;
}
