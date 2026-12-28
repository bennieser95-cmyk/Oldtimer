import { aendern, loeschen } from "@/server/eintraege.ts";

export { OPTIONS } from "@/server/http.ts";
export const PATCH = aendern();
export const DELETE = loeschen();
