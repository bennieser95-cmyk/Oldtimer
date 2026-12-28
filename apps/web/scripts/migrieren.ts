// `pnpm migrate`: spielt Migrationen in die Datenbank aus DATABASE_URL ein (Produktivbetrieb).
import { behaelterAnlegen } from "../src/server/speicher.ts";
import { migrieren } from "./datenbank.ts";
import { FREMD, lokalVorbereiten } from "./umgebung.ts";

const datenbank = FREMD ? null : await lokalVorbereiten();
await migrieren(process.env.DATABASE_URL!);
await behaelterAnlegen();
if (datenbank && !datenbank.liefSchon) await datenbank.stoppen();
console.log("Datenbank ist auf dem neuesten Stand.");
