import { beforeAll, describe, expect, it } from "vitest";
import { anfrage, AUTO, bestand, datei, jpeg, konto, PDF, ROUTEN, type Bestand, type Konto } from "./hilfe.ts";

// Findet jede route.ts selbst. Eine neue Route ohne Besitzprüfung lässt diese Tests also durchfallen.
const EINFACH = ["aufgaben", "tankungen", "termine", "kosten"];
const FAELLE = ROUTEN.filter((r) => !r.pfad.startsWith("/api/auth"))
  .flatMap((r) => (r.pfad.includes("[ressource]") ? EINFACH.map((n) => ({ ...r, pfad: r.pfad.replace("[ressource]", n) })) : [r]))
  .flatMap((r) => r.methoden.map((methode) => ({ methode, muster: r.pfad, art: r.pfad.split("/")[2] as keyof Bestand })));

const formular = (inhalt: File, felder: Record<string, string> = {}) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(felder)) f.append(k, v);
  f.append("datei", inhalt);
  return f;
};
/** Gültige Anfrage für den Bestand b. So liegt eine Ablehnung nur am Besitz. */
async function gueltig(methode: string, muster: string, art: keyof Bestand, b: Bestand) {
  const fahrzeugId = b.fahrzeuge;
  let pfad = muster.replace("[id]", b[art]);
  let body: unknown;
  if (muster.endsWith("/bilder")) {
    body = methode === "PUT" ? { ids: [b.bilder] } : formular(datei(await jpeg().toBuffer(), "a.jpg", "image/jpeg"));
  } else if (muster === "/api/belege") body = formular(datei(await jpeg().toBuffer(), "a.jpg", "image/jpeg"));
  else if (methode === "PATCH") body = art === "fahrzeuge" ? { farbe: "Blau" } : art === "tankungen" ? { notiz: "neu" } : art === "kosten" ? { beschreibung: "neu" } : { titel: "neu" };
  else if (methode === "POST") body = {
    fahrzeuge: AUTO,
    aufgaben: { fahrzeugId, titel: "x", bereich: "motor", prioritaet: "hoch" },
    tankungen: { fahrzeugId, datum: "2026-05-01", kmStand: 1, liter: 1, betragCent: 1, vollgetankt: true },
    termine: { fahrzeugId, titel: "x", art: "hu", datum: "2026-05-01", erledigt: false },
    kosten: { fahrzeugId, datum: "2026-05-01", kategorie: "teile", betragCent: 1, beschreibung: "x" },
    dokumente: formular(PDF, { fahrzeugId, titel: "x", art: "rechnung" }),
    bilder: undefined,
    stufe: { aktion: "einmal" },
  }[art];
  else if (methode === "GET" && !muster.includes("[id]") && art !== "fahrzeuge") pfad += `?fahrzeugId=${fahrzeugId}`;
  const init: RequestInit = { method: methode };
  if (body instanceof FormData) init.body = body;
  else if (body) Object.assign(init, { body: JSON.stringify(body), headers: { "content-type": "application/json" } });
  return { pfad, init };
}

describe("Anmeldung und Besitz", () => {
  let a: Konto, b: Konto, vonA: Bestand;
  beforeAll(async () => {
    [a, b] = [await konto("A"), await konto("B")];
    vonA = await bestand(a);
  });

  it("findet alle Routen", () => expect(FAELLE.length).toBeGreaterThanOrEqual(28));

  it.for(FAELLE)("$methode $muster", async ({ methode, muster, art }) => {
    const bau = () => gueltig(methode, muster, art, vonA);
    const ohne = await bau();
    const r401 = await anfrage(ohne.pfad, ohne.init);
    expect(r401.status).toBe(401);
    expect(await r401.json()).toEqual({ fehler: "Bitte anmelden.", felder: {} });

    const fremd = await bau();
    const rFremd = await b.hol(fremd.pfad, fremd.init);
    if (muster === "/api/fahrzeuge") {
      // Ohne ID: B arbeitet nur mit dem eigenen, zu Beginn leeren Bestand.
      expect(rFremd.status).toBe(methode === "GET" ? 200 : 201);
      if (methode === "GET") expect(await rFremd.json()).toEqual([]);
    } else if (muster === "/api/stufe" || muster === "/api/export" || muster === "/api/belege") {
      // Auch ohne ID: Stufe und Export gelten immer dem angemeldeten Konto, Belege speichern nichts. Den Inhalt prüfen die eigenen Tests.
      expect(rFremd.status).toBe(200);
    } else {
      expect(rFremd.status).toBe(404);
      expect(await rFremd.json()).toEqual({ fehler: "Nicht gefunden.", felder: {} });
    }
    if (muster.includes("[id]")) {
      const { init } = await bau();
      expect((await a.hol(muster.replace("[id]", crypto.randomUUID()), init)).status).toBe(404);
      const { init: init2 } = await bau();
      expect((await a.hol(muster.replace("[id]", "1"), init2)).status).toBe(404);
    }

    // Gegenprobe: Dieselbe Anfrage klappt beim Besitzer. Löschen und Ordnen brauchen einen frischen Bestand.
    const eigen = methode === "DELETE" || methode === "PUT" ? await gueltig(methode, muster, art, await bestand(a)) : await bau();
    const rEigen = await a.hol(eigen.pfad, eigen.init);
    expect(rEigen.status).toBe(methode === "DELETE" ? 204 : methode === "POST" && muster !== "/api/stufe" && muster !== "/api/belege" ? 201 : 200);
    if (methode === "DELETE") expect((await a.hol(eigen.pfad, eigen.init)).status).toBe(404);
  });

  it("Listen ohne Filter zeigen nichts Fremdes", async () => {
    const c = await konto("C");
    for (const n of [...EINFACH, "dokumente", "fahrzeuge"]) expect(await (await c.hol(`/api/${n}`)).json()).toEqual([]);
  });

  it("fremde Bilder lassen sich nicht einsortieren", async () => {
    const vonB = await bestand(b);
    await expect(b.api.fahrzeuge.bilderOrdnen(vonB.fahrzeuge, [vonB.bilder, vonA.bilder])).rejects.toMatchObject({ status: 400 });
  });

  it("ein Eintrag kann nicht auf ein anderes Fahrzeug umziehen", async () => {
    const vonB = await bestand(b);
    const r = await b.hol(`/api/aufgaben/${vonB.aufgaben}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ fahrzeugId: vonA.fahrzeuge, titel: "neu" }) });
    expect(await r.json()).toMatchObject({ fahrzeugId: vonB.fahrzeuge, titel: "neu" });
  });

  it("unbekannte Namen geben 404", async () => {
    expect((await a.hol("/api/constructor")).status).toBe(404);
    expect((await a.hol("/api/gibtsnicht")).status).toBe(404);
  });
});
