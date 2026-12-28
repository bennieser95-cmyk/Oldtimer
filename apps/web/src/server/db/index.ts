import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.ts";

// Der Entwicklungsserver lädt Module neu; ohne den Umweg über globalThis blieben alte Verbindungen offen.
const g = globalThis as { oldtimerPool?: Pool };
export const pool = (g.oldtimerPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 10 })
  // Bricht eine ruhende Verbindung ab, meldet pg das hier; ohne Zuhörer beendet es den Server.
  .on("error", (e) => console.error("Datenbankverbindung verloren:", e.message)));

export const db = drizzle(pool, { schema, casing: "snake_case" });
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
