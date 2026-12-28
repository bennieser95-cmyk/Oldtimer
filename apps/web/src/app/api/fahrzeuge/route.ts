import { fahrzeugSchema } from "@oldtimer/shared";
import { db } from "@/server/db/index.ts";
import { fahrzeug } from "@/server/db/schema.ts";
import { alsFahrzeug, fahrzeugeLaden } from "@/server/fahrzeuge.ts";
import { json, jsonLesen, pruefen, route } from "@/server/http.ts";
import { fahrzeugErlaubt } from "@/server/stufe.ts";

export { OPTIONS } from "@/server/http.ts";

export const GET = route(async ({ nutzerId }) => json(await fahrzeugeLaden(nutzerId)));

export const POST = route(async ({ req, nutzerId }) => {
  const e = pruefen(fahrzeugSchema, await jsonLesen(req));
  const neu = await db.transaction(async (tx) => {
    await fahrzeugErlaubt(tx, nutzerId);
    return (await tx.insert(fahrzeug).values({ ...e, nutzerId }).returning())[0]!;
  });
  return json(alsFahrzeug(neu, []), 201);
});
