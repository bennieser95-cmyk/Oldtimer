import { and, eq } from "drizzle-orm";
import { bildHolen, bildMerken } from "@/server/cache.ts";
import { db } from "@/server/db/index.ts";
import { bild, fahrzeug } from "@/server/db/schema.ts";
import { Fehler, id, leer, nichtGefunden, route } from "@/server/http.ts";
import { bildSchluessel, bildSchluesselAlle, BREITEN, entfernen, lesen } from "@/server/speicher.ts";

export { OPTIONS } from "@/server/http.ts";

type P = { id: string };

async function pruefeBesitz(nutzerId: string, bildId: string) {
  const [b] = await db.select({ id: bild.id }).from(bild).innerJoin(fahrzeug, eq(fahrzeug.id, bild.fahrzeugId))
    .where(and(eq(bild.id, id(bildId)), eq(fahrzeug.nutzerId, nutzerId)));
  if (!b) throw nichtGefunden();
}

export const GET = route<P>(async ({ req, nutzerId, p }) => {
  const b = Number(new URL(req.url).searchParams.get("b") ?? 2000);
  if (!(BREITEN as readonly number[]).includes(b)) throw new Fehler(400, `Breite: ${BREITEN.join(", ")}`);
  const schluessel = bildSchluessel(nutzerId, id(p.id).toLowerCase(), b);
  // Im Schlüssel steht der Nutzer: Was hier liegt, gehört ihm.
  let inhalt = bildHolen(schluessel);
  if (!inhalt) {
    await pruefeBesitz(nutzerId, p.id);
    bildMerken(schluessel, (inhalt = await lesen(schluessel)));
  }
  return new Response(new Uint8Array(inhalt), {
    headers: { "content-type": "image/webp", "cache-control": "private, max-age=31536000, immutable", "x-content-type-options": "nosniff" },
  });
});

export const DELETE = route<P>(async ({ nutzerId, p }) => {
  await pruefeBesitz(nutzerId, p.id);
  await db.delete(bild).where(eq(bild.id, p.id));
  await entfernen(bildSchluesselAlle(nutzerId, p.id));
  return leer();
});
