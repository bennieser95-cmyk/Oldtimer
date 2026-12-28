import { and, eq } from "drizzle-orm";
import { db } from "@/server/db/index.ts";
import { dokument, fahrzeug } from "@/server/db/schema.ts";
import { id, nichtGefunden, route } from "@/server/http.ts";
import { dokumentSchluessel, lesen } from "@/server/speicher.ts";

export { OPTIONS } from "@/server/http.ts";

export const GET = route<{ id: string }>(async ({ nutzerId, p }) => {
  const [d] = await db.select({ mime: dokument.mime, dateiname: dokument.dateiname }).from(dokument)
    .innerJoin(fahrzeug, eq(fahrzeug.id, dokument.fahrzeugId)).where(and(eq(dokument.id, id(p.id)), eq(fahrzeug.nutzerId, nutzerId)));
  if (!d) throw nichtGefunden();
  const name = encodeURIComponent(d.dateiname.toWellFormed()).replace(/['()*]/g, (z) => `%${z.charCodeAt(0).toString(16).toUpperCase()}`);
  return new Response(new Uint8Array(await lesen(dokumentSchluessel(nutzerId, p.id))), {
    headers: {
      "content-type": d.mime,
      "content-disposition": `attachment; filename="${d.dateiname.replace(/[^\x20-\x7e]|["\\]/g, "_")}"; filename*=UTF-8''${name}`,
      "cache-control": "private, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
});
