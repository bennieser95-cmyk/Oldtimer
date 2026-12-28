import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { datenVergessen } from "@/server/cache.ts";
import { db } from "@/server/db/index.ts";
import * as s from "@/server/db/schema.ts";
import { AUTO, datei, jpeg, konto, PDF, type Konto } from "./hilfe.ts";

const kostenlos = () => konto("K", { kostenlos: true });
const gestern = () => new Date(Date.now() - 86_400_000);
const inTagen = (bis: string | null) => (Date.parse(bis!) - Date.now()) / 86_400_000;
const zeile = (k: Konto) => db.select().from(s.stufe).where(eq(s.stufe.nutzerId, k.id));
/** Am Server vorbei, darum den Cache selbst leeren. */
const setzen = async (k: Konto, werte: Partial<typeof s.stufe.$inferInsert>) => {
  await db.update(s.stufe).set(werte).where(eq(s.stufe.nutzerId, k.id));
  datenVergessen(k.id);
};

afterEach(() => { process.env.KAUF_SIMULIERT = "1"; });

describe("Stufe", () => {
  it("ohne Eintrag kostenlos", async () => {
    const k = await kostenlos();
    expect(await k.api.stufe()).toEqual({ art: "kostenlos", bis: null, testMoeglich: true, simuliert: true });
  });

  it("Test: 7 Tage, nur einmal, auch bei doppeltem Klick", async () => {
    const k = await kostenlos();
    const beide = await Promise.allSettled([k.api.stufeAendern("testen"), k.api.stufeAendern("testen")]);
    expect(beide.map((b) => b.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(beide.find((b) => b.status === "rejected")).toMatchObject({ reason: { status: 409 } });
    const t = await k.api.stufe();
    expect(t).toMatchObject({ art: "test", testMoeglich: false });
    expect(inTagen(t.bis)).toBeCloseTo(7, 1);

    await setzen(k, { testBis: gestern() });
    expect(await k.api.stufe()).toMatchObject({ art: "kostenlos", bis: null, testMoeglich: false });
    await expect(k.api.stufeAendern("testen")).rejects.toMatchObject({ status: 409 });
  });

  it("Abo verlängert ab dem Ende, abgelaufen ab jetzt; Vorrang einmal vor abo vor test", async () => {
    const k = await kostenlos();
    await k.api.stufeAendern("testen");
    expect(inTagen((await k.api.stufeAendern("abo")).bis)).toBeCloseTo(365, -1);
    expect(inTagen((await k.api.stufeAendern("abo")).bis)).toBeCloseTo(730, -1);
    await setzen(k, { aboBis: gestern() });
    expect(await k.api.stufe()).toMatchObject({ art: "test" });
    expect(inTagen((await k.api.stufeAendern("abo")).bis)).toBeCloseTo(365, -1);

    expect(await k.api.stufeAendern("einmal")).toMatchObject({ art: "einmal", bis: null });
    const [erst] = await zeile(k);
    await k.api.stufeAendern("einmal");
    expect((await zeile(k))[0]!.einmalAm).toEqual(erst!.einmalAm);

    expect(await k.api.stufeAendern("zuruecksetzen")).toEqual({ art: "kostenlos", bis: null, testMoeglich: true, simuliert: true });
  });

  it("ohne KAUF_SIMULIERT lässt sich nichts freischalten", async () => {
    const k = await kostenlos();
    delete process.env.KAUF_SIMULIERT;
    for (const aktion of ["testen", "abo", "einmal", "zuruecksetzen"] as const)
      await expect(k.api.stufeAendern(aktion)).rejects.toMatchObject({ status: 503, message: "Käufe sind noch nicht möglich." });
    expect(await k.api.stufe()).toMatchObject({ art: "kostenlos", simuliert: false });
    expect(await zeile(k)).toEqual([]);
  });

  it("unbekannte Aktion gibt 400", async () => {
    await expect((await kostenlos()).api.stufeAendern("gratis" as never)).rejects.toMatchObject({ status: 400 });
  });
});

describe("Grenzen der Stufe", () => {
  it("kostenlos ein Fahrzeug, auch gleichzeitig", async () => {
    const k = await kostenlos();
    const alle = await Promise.allSettled([1, 2, 3, 4].map(() => k.api.fahrzeuge.neu(AUTO)));
    expect(alle.filter((a) => a.status === "fulfilled")).toHaveLength(1);
    for (const a of alle) if (a.status === "rejected") expect(a.reason).toMatchObject({ status: 402 });
    expect(await k.api.fahrzeuge.liste()).toHaveLength(1);
    await k.api.stufeAendern("einmal");
    await k.api.fahrzeuge.neu(AUTO);
  });

  it("gesperrtes Fahrzeug: nichts Neues, alles andere geht", async () => {
    const k = await konto();
    const frei = (await k.api.fahrzeuge.neu(AUTO)).id;
    const zu = (await k.api.fahrzeuge.neu(AUTO)).id;
    const foto = async () => datei(await jpeg().toBuffer(), "a.jpg", "image/jpeg");
    const neu = (fahrzeugId: string) => [
      () => k.api.aufgaben.neu({ fahrzeugId, titel: "x", bereich: "motor", prioritaet: "hoch" }),
      () => k.api.tankungen.neu({ fahrzeugId, datum: "2026-05-01", kmStand: 1, liter: 1, betragCent: 1, vollgetankt: true }),
      () => k.api.termine.neu({ fahrzeugId, titel: "x", art: "hu", datum: "2026-05-01", erledigt: false }),
      () => k.api.kosten.neu({ fahrzeugId, datum: "2026-05-01", kategorie: "teile", betragCent: 1, beschreibung: "x" }),
      () => k.api.dokumente.neu({ fahrzeugId, titel: "x", art: "rechnung" }, PDF),
      async () => k.api.fahrzeuge.bildHochladen(fahrzeugId, await foto()),
    ];
    const [aufgabe, , , , , bild] = await Promise.all(neu(zu).map((n) => n() as Promise<{ id: string }>));
    await setzen(k, { einmalAm: null, aboBis: gestern() });

    for (const n of [...neu(zu), ...neu(zu.toUpperCase())]) await expect(n()).rejects.toMatchObject({ status: 402 });
    for (const n of neu(frei)) await n();

    await k.api.aufgaben.aendern(aufgabe!.id, { titel: "geändert" });
    await k.api.fahrzeuge.aendern(zu, { farbe: "Blau" });
    await k.api.fahrzeuge.bilderOrdnen(zu, [bild!.id]);
    expect(await k.api.aufgaben.liste(zu)).toHaveLength(1);
    expect((await k.hol(`/api/fahrzeuge/${zu}/mappe`)).status).toBe(200);
    await k.api.aufgaben.loeschen(aufgabe!.id);
    await k.api.bildLoeschen(bild!.id);

    // Fremde Fahrzeuge bleiben 404, nicht 402.
    for (const n of neu((await (await konto()).api.fahrzeuge.neu(AUTO)).id)) await expect(n()).rejects.toMatchObject({ status: 404 });
  });
});
