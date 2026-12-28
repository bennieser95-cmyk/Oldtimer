// `pnpm demo`: setzt das Demo-Konto auf den Ausgangszustand zurück. Andere Konten bleiben unberührt.
import { migrieren } from "./datenbank.ts";
import { FREMD, lokalVorbereiten } from "./umgebung.ts";

if (FREMD) {
  console.error("DATABASE_URL zeigt auf eine andere Datenbank. Demo-Daten (mit bekanntem Passwort) gibt es nur lokal.");
  process.exit(1);
}
const datenbank = await lokalVorbereiten();
try {
  await migrieren(datenbank.url);
  await (await import("./demo-daten.ts")).demoEinspielen();
  await (await import("../src/server/db/index.ts")).pool.end();
} finally {
  if (!datenbank.liefSchon) await datenbank.stoppen();
}
