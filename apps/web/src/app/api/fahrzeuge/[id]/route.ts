import { fahrzeugPatch } from "@oldtimer/shared";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db/index.ts";
import { fahrzeug } from "@/server/db/schema.ts";
import { fahrzeugLaden, fahrzeugLoeschen } from "@/server/fahrzeuge.ts";
import { id, json, jsonLesen, leer, pruefen, route } from "@/server/http.ts";

export { OPTIONS } from "@/server/http.ts";

type P = { id: string };

export const GET = route<P>(async ({ nutzerId, p }) => json(await fahrzeugLaden(nutzerId, id(p.id))));

export const PATCH = route<P>(async ({ req, nutzerId, p }) => {
  const fahrzeugId = id(p.id);
  const e = pruefen(fahrzeugPatch, await jsonLesen(req));
  if (Object.keys(e).length) await db.update(fahrzeug).set(e).where(and(eq(fahrzeug.id, fahrzeugId), eq(fahrzeug.nutzerId, nutzerId)));
  return json(await fahrzeugLaden(nutzerId, fahrzeugId));
});

export const DELETE = route<P>(async ({ nutzerId, p }) => {
  await fahrzeugLoeschen(nutzerId, id(p.id));
  return leer();
});
