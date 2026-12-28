import { mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { datenbankStarten, migrieren } from "../../scripts/datenbank.ts";

/** Eigenes Postgres in einem Wegwerfordner auf einem freien Port. Die Entwicklungsdaten bleiben unberührt. */
export default async function aufbau() {
  const ordner = await mkdtemp(path.join(os.tmpdir(), "oldtimer-test-"));
  const port = await new Promise<number>((fertig) => {
    const s = net.createServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address() as net.AddressInfo;
      s.close(() => fertig(port));
    });
  });
  const datenbank = await datenbankStarten(path.join(ordner, "postgres"), port, "-c fsync=off");
  await migrieren(datenbank.url);
  Object.assign(process.env, {
    DATABASE_URL: datenbank.url, DATEIEN_ORDNER: path.join(ordner, "dateien"),
    LOKALBETRIEB: "1", SUPABASE_URL: "", SUPABASE_SECRET_KEY: "", KAUF_SIMULIERT: "1", BETTER_AUTH_SECRET: "nur-fuer-tests-0123456789-abcdefghijklmnop",
  });
  return async () => {
    await datenbank.stoppen();
    await rm(ordner, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  };
}
