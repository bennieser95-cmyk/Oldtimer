import { STUFENAKTIONEN } from "@oldtimer/shared";
import { z } from "zod";
import { json, jsonLesen, pruefen, route } from "@/server/http.ts";
import { stufeAendern, stufeLaden } from "@/server/stufe.ts";

export { OPTIONS } from "@/server/http.ts";

const eingabe = z.object({ aktion: z.enum(STUFENAKTIONEN) });

export const GET = route(async ({ nutzerId }) => json(await stufeLaden(nutzerId)));
export const POST = route(async ({ req, nutzerId }) => json(await stufeAendern(nutzerId, pruefen(eingabe, await jsonLesen(req)).aktion)));
