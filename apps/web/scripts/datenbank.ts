import { execFile, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { setTimeout as warten } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const NAME = "oldtimer"; // Nutzer, Passwort und Datenbank. Der Server hört nur auf diesen Rechner (127.0.0.1).
export const lokaleUrl = (port: number) => `postgres://${NAME}:${NAME}@127.0.0.1:${port}/${NAME}`;

/**
 * Startet das Postgres aus dem Paket embedded-postgres über dessen pg_ctl. Der Starter des Pakets selbst
 * bricht Postgres unter Windows hart ab und beendet bei Strg+C sofort den ganzen Prozess.
 * Läuft die Datenbank schon (zweites Skript, Rest eines harten Abbruchs), wird sie weiterbenutzt.
 */
export async function datenbankStarten(ordner: string, port: number, zusatz = "") {
  const { initdb, pg_ctl } = (await import(`@embedded-postgres/${os.platform() === "win32" ? "windows" : os.platform()}-${os.arch()}`)) as Record<"initdb" | "pg_ctl", string>;
  // Neben dem Datenordner: Nach einem Absturz öffnet Postgres alles darin und wartet sonst 30 s auf das eigene Protokoll.
  const protokoll = `${ordner}.log`;
  // „ignore“, weil Postgres sonst die Ausgabe des Skripts offen hält und das Warten nie endet.
  const steuern = (...args: string[]) => new Promise<number>((fertig, fehler) =>
    spawn(pg_ctl, ["-D", ordner, ...args], { stdio: "ignore", windowsHide: true }).on("error", fehler).on("exit", (c) => fertig(c ?? 1)));

  if (!existsSync(path.join(ordner, "PG_VERSION"))) {
    // Erst fertig anlegen, dann umbenennen: ein Abbruch mittendrin hinterlässt keine halbe Datenbank.
    const neu = `${ordner}.neu`, passwort = `${ordner}.passwort`;
    await rm(neu, { recursive: true, force: true });
    await mkdir(path.dirname(ordner), { recursive: true });
    await writeFile(passwort, NAME);
    // Eingebautes C.UTF-8: gleiches Verhalten auf jedem Rechner, Groß/Klein auch bei Umlauten.
    await promisify(execFile)(initdb, ["-D", neu, "-U", NAME, `--pwfile=${passwort}`, "-A", "scram-sha-256", "-E", "UTF8",
      "--locale=C", "--locale-provider=builtin", "--builtin-locale=C.UTF-8"], { windowsHide: true }).finally(() => rm(passwort, { force: true }));
    await rename(neu, ordner);
  }

  // Nach einem harten Abbruch laufen Reste noch kurz weiter: Dann meldet „status“ einen Server, der nicht mehr
  // antwortet, oder „start“ scheitert. Beides gibt sich nach ein paar Sekunden. Eine verwaiste postmaster.pid erkennt Postgres selbst.
  const verwaltung = lokaleUrl(port).replace(/\w+$/, "postgres");
  let liefSchon = true, c: pg.Client | undefined;
  for (let versuch = 0; !c; versuch++) {
    if (versuch) await warten(1000);
    if ((await steuern("status")) !== 0) {
      liefSchon = false;
      await steuern("start", "-w", "-t", "60", "-l", protokoll, "-o", `-p ${port} -c listen_addresses=127.0.0.1 ${zusatz}`);
      if ((await steuern("status")) !== 0 && versuch < 5) continue;
    }
    const neu = new pg.Client({ connectionString: verwaltung });
    try {
      await neu.connect();
      c = neu;
    } catch (e) {
      if (versuch < 5) continue;
      const ende = await readFile(protokoll, "utf8").catch(() => "");
      throw new Error(`Postgres startet nicht (Port ${port}):\n${ende.split("\n").slice(-15).join("\n")}`, { cause: e });
    }
  }
  if (!(await c.query("select 1 from pg_database where datname = $1", [NAME])).rowCount) await c.query(`create database ${NAME}`);
  await c.end();
  return { url: lokaleUrl(port), liefSchon, stoppen: () => steuern("stop", "-m", "fast", "-w") };
}

export async function migrieren(url: string) {
  const pool = new pg.Pool({ connectionString: url, max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
  } finally {
    await pool.end();
  }
}
