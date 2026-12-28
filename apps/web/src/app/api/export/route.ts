import { Readable } from "node:stream";
import { exportErzeugen } from "@/server/export.ts";
import { route } from "@/server/http.ts";

export { OPTIONS } from "@/server/http.ts";

/** Alle eigenen Daten, in jeder Stufe. */
export const GET = route(async ({ req, nutzerId }) => {
  const zip = await exportErzeugen(nutzerId, req.signal);
  const heute = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date());
  return new Response(Readable.toWeb(zip) as ReadableStream, {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="Oldtimer-Garage-Export-${heute}.zip"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
});
