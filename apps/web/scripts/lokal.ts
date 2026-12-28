// `pnpm dev` und `pnpm start`: Datenbank, Migrationen, Demo-Daten, dann Next auf Port 3000 für das ganze WLAN.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import net from "node:net";
import { migrieren } from "./datenbank.ts";
import { FREMD, lokalVorbereiten } from "./umgebung.ts";

const modus = process.argv[2] === "start" ? "start" : "dev";
const PORT = 3000;

// Zuerst prüfen: Ein versehentlicher zweiter Start darf dem ersten nicht am Ende die Datenbank wegnehmen.
await new Promise<void>((frei) => {
  const probe = net.createServer().once("error", () => {
    console.error(`Port ${PORT} ist schon belegt. Läuft die Webseite bereits? http://localhost:${PORT}`);
    process.exit(1);
  });
  probe.listen(PORT, "0.0.0.0", () => probe.close(() => frei()));
});

if (FREMD && modus === "dev") {
  process.env.LOKALBETRIEB ??= "1";
  process.env.KAUF_SIMULIERT ??= "1";
}
const datenbank = FREMD ? null : await lokalVorbereiten();
let code = 1;
try {
  await migrieren(process.env.DATABASE_URL!);
  await (await import("../src/server/speicher.ts")).behaelterAnlegen();
  if (datenbank) {
    await (await import("./demo-daten.ts")).demoFallsLeer();
    await (await import("../src/server/db/index.ts")).pool.end();
  }

  const next = spawn(process.execPath, [createRequire(import.meta.url).resolve("next/dist/bin/next"), modus, "-H", "0.0.0.0", "-p", String(PORT)], { stdio: "inherit" });
  // Strg+C (und das Schließen des Fensters) erreicht Next direkt über das Terminal. Dieses Skript wartet nur,
  // bis Next fertig ist, und stoppt dann die Datenbank. next.kill() würde Next unter Windows hart abbrechen.
  for (const s of ["SIGINT", "SIGHUP", "SIGBREAK"] as const) process.on(s, () => {});
  process.on("SIGTERM", () => next.kill());
  code = await new Promise<number>((fertig) => next.on("exit", (c) => fertig(c ?? 0)));
} catch (e) {
  console.error(e);
} finally {
  await datenbank?.stoppen();
}
process.exit(code);
