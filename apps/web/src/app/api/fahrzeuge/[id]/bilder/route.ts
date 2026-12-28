import { MAX_BILD_BYTES } from "@oldtimer/shared";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db/index.ts";
import { bild } from "@/server/db/schema.ts";
import { bildHinzufuegen, fahrzeugLaden, fahrzeugSperren } from "@/server/fahrzeuge.ts";
import { dateiLesen, Fehler, id, json, jsonLesen, pruefen, route } from "@/server/http.ts";

export { OPTIONS } from "@/server/http.ts";

type P = { id: string };

export const POST = route<P>(async ({ req, nutzerId, p }) => {
  const fahrzeugId = id(p.id);
  await fahrzeugLaden(nutzerId, fahrzeugId); // vor dem Einlesen: fremde Fahrzeuge kosten keinen Upload
  const { inhalt } = await dateiLesen(req, MAX_BILD_BYTES);
  return json(await bildHinzufuegen(nutzerId, fahrzeugId, inhalt), 201);
});

const reihenfolge = z.object({ ids: z.array(z.uuid()) });

export const PUT = route<P>(async ({ req, nutzerId, p }) => {
  const fahrzeugId = id(p.id);
  const { ids } = pruefen(reihenfolge, await jsonLesen(req));
  await db.transaction(async (tx) => {
    await fahrzeugSperren(tx, nutzerId, fahrzeugId);
    const vorhanden = await tx.select({ id: bild.id }).from(bild).where(eq(bild.fahrzeugId, fahrzeugId));
    const neu = new Set(ids);
    if (neu.size !== ids.length || neu.size !== vorhanden.length || !vorhanden.every((b) => neu.has(b.id)))
      throw new Fehler(400, "Die Bilder haben sich inzwischen geändert. Bitte neu laden.");
    if (ids.length) await tx.update(bild).set({ position: sql`array_position(${sql.param(ids)}::uuid[], ${bild.id})` }).where(eq(bild.fahrzeugId, fahrzeugId));
  });
  return json((await fahrzeugLaden(nutzerId, fahrzeugId)).bilder);
});
