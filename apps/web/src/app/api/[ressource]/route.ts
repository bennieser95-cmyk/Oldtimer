import { anlegen, liste } from "@/server/eintraege.ts";

// Aufgaben, Tankungen, Termine und Kosten. Unbekannte Namen geben 404.
export { OPTIONS } from "@/server/http.ts";
export const GET = liste();
export const POST = anlegen();
