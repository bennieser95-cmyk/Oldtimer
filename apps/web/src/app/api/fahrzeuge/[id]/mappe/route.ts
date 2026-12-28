import { fahrzeugLaden } from "@/server/fahrzeuge.ts";
import { id, route } from "@/server/http.ts";
import { fahrzeugMappe } from "@/server/mappe/fahrzeug-mappe.ts";

export { OPTIONS } from "@/server/http.ts";

export const GET = route<{ id: string }>(async ({ nutzerId, p }) => {
  // Zuerst der Besitz (sonst 404): Die Mappe filtert nur nach dem Fahrzeug.
  const fahrzeug = await fahrzeugLaden(nutzerId, id(p.id));
  const pdf = await fahrzeugMappe(nutzerId, fahrzeug);

  const name = `Fahrzeugmappe ${fahrzeug.marke} ${fahrzeug.modell}`.toWellFormed().replace(/[\s\\/:*?"<>|\p{C}]+/gu, "-").slice(0, 100) + ".pdf";
  const umlaute: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", Ä: "Ae", Ö: "Oe", Ü: "Ue", ß: "ss" };
  const einfach = name.replace(/[äöüÄÖÜß]/g, (z) => umlaute[z]!).normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\x20-\x7e]/g, "_");
  const kodiert = encodeURIComponent(name).replace(/['()*]/g, (z) => `%${z.charCodeAt(0).toString(16).toUpperCase()}`);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${einfach}"; filename*=UTF-8''${kodiert}`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
});
