import { eq } from "drizzle-orm";
import { MAX_NAME, pruefen } from "@oldtimer/shared/anmeldung";
import { describe, expect, it } from "vitest";
import { db } from "@/server/db/index.ts";
import { verification } from "@/server/db/schema.ts";
import { konto, PASSWORT, post } from "./hilfe.ts";

const LEER = " \t\u00a0      ";
const PASSWORD_BLANK = "Das Passwort darf nicht nur aus Leerzeichen bestehen.";
const INVALID_EMAIL = "Bitte eine gültige E-Mail-Adresse angeben.";

/** Status 400, Code und Meldung stimmen, und die Apps zeigen die Meldung am richtigen Feld. */
async function abgelehnt(r: Response, code: string, meldung: string, feld: "email" | "name" | "passwort") {
  const daten = await r.json();
  expect([r.status, daten.code, daten.message]).toEqual([400, code, meldung]);
  await expect(pruefen(Promise.resolve({ data: null, error: { status: r.status, code: daten.code } }))).rejects.toMatchObject({ felder: { [feld]: meldung } });
}

let nr = 0;
const registrieren = (werte: object = {}) =>
  post("/api/auth/sign-up/email", { email: `anmeldung${++nr}@example.org`, password: PASSWORT, name: "Test", ...werte });
const anmelden = async (email: string, password: string) => (await post("/api/auth/sign-in/email", { email, password })).status;
const aendern = (cookie: string, newPassword: unknown) =>
  post("/api/auth/change-password", { currentPassword: PASSWORT, newPassword }, { cookie });
const umbenennen = (cookie: string, werte: object) => post("/api/auth/update-user", werte, { cookie });

async function resetToken(k: { id: string; email: string }) {
  expect((await post("/api/auth/request-password-reset", { email: k.email, redirectTo: "/passwort-neu" })).status).toBe(200);
  const [zeile] = await db.select().from(verification).where(eq(verification.value, k.id));
  return zeile.identifier.replace("reset-password:", "");
}

describe("Passwort nur aus Leerzeichen", () => {
  it("wird beim Registrieren abgelehnt", async () => {
    await abgelehnt(await registrieren({ password: LEER }), "PASSWORD_BLANK", PASSWORD_BLANK, "passwort");
  });
  it("wird beim Ändern abgelehnt, das alte gilt weiter", async () => {
    const k = await konto();
    await abgelehnt(await aendern(k.cookie, LEER), "PASSWORD_BLANK", PASSWORD_BLANK, "passwort");
    expect(await anmelden(k.email, PASSWORT)).toBe(200);
  });
  it("wird beim Zurücksetzen abgelehnt, altes Passwort und Link gelten weiter", async () => {
    const k = await konto();
    const token = await resetToken(k);
    await abgelehnt(await post("/api/auth/reset-password", { token, newPassword: LEER }), "PASSWORD_BLANK", PASSWORD_BLANK, "passwort");
    expect(await anmelden(k.email, PASSWORT)).toBe(200);
    expect((await post("/api/auth/reset-password", { token, newPassword: " neu mit Leerzeichen " })).status).toBe(200);
    expect(await anmelden(k.email, " neu mit Leerzeichen ")).toBe(200);
  });
  it("sperrt das Anmelden nicht", async () => {
    const k = await konto();
    const r = await post("/api/auth/sign-in/email", { email: k.email, password: LEER });
    expect([r.status, (await r.json()).code]).toEqual([401, "INVALID_EMAIL_OR_PASSWORD"]);
  });
  it("erlaubt Leerzeichen im Passwort, beim Registrieren und Ändern", async () => {
    expect((await registrieren({ password: "  mit Leerzeichen  " })).status).toBe(200);
    const k = await konto();
    expect((await aendern(k.cookie, "drei kleine Wörter")).status).toBe(200);
    expect(await anmelden(k.email, "drei kleine Wörter")).toBe(200);
  });
});

describe("Name", () => {
  const zuLang = "x".repeat(MAX_NAME + 1);
  const genau = "x".repeat(MAX_NAME);

  it("ist beim Registrieren Pflicht", async () => {
    for (const name of [undefined, null, "", "  \t ", 5, ["a"]])
      await abgelehnt(await registrieren({ name }), "NAME_REQUIRED", "Bitte ausfüllen.", "name");
  });
  it("hat beim Registrieren höchstens 80 Zeichen", async () => {
    await abgelehnt(await registrieren({ name: zuLang }), "NAME_TOO_LONG", "Höchstens 80 Zeichen.", "name");
    expect((await registrieren({ name: genau })).status).toBe(200);
  });
  it("darf beim Ändern nicht leer sein", async () => {
    const k = await konto("Alt");
    for (const name of [null, "", "   ", 5, {}])
      await abgelehnt(await umbenennen(k.cookie, { name }), "NAME_REQUIRED", "Bitte ausfüllen.", "name");
  });
  it("hat beim Ändern höchstens 80 Zeichen", async () => {
    const k = await konto("Alt");
    await abgelehnt(await umbenennen(k.cookie, { name: zuLang }), "NAME_TOO_LONG", "Höchstens 80 Zeichen.", "name");
    expect((await umbenennen(k.cookie, { name: genau })).status).toBe(200);
  });
  it("wird beim Ändern nur geprüft, wenn er mitkommt", async () => {
    const k = await konto();
    expect((await umbenennen(k.cookie, { image: "https://example.org/a.jpg" })).status).toBe(200);
  });
});

describe("Ungültige E-Mail-Adresse", () => {
  const FALSCH = [undefined, null, "", "abc", "a@b", 5, { a: 1 }];

  it.each([
    ["/sign-up/email", { password: PASSWORT, name: "Test" }],
    ["/sign-in/email", { password: PASSWORT }],
    ["/request-password-reset", {}],
  ])("wird bei %s abgelehnt", async (pfad, rest) => {
    for (const email of FALSCH)
      await abgelehnt(await post(`/api/auth${pfad}`, { ...rest, email }), "INVALID_EMAIL", INVALID_EMAIL, "email");
  });
});

describe("Falsche Typen", () => {
  it("führen nie zu einem Serverfehler", async () => {
    const k = await konto();
    const token = await resetToken(k);
    for (const wert of [undefined, null, 5, true, [" "], {}]) {
      for (const r of [await registrieren({ password: wert }), await aendern(k.cookie, wert), await post("/api/auth/reset-password", { token, newPassword: wert })])
        expect([wert, r.status]).toEqual([wert, 400]);
    }
    for (const body of [null, [], "text", 5])
      for (const pfad of ["/sign-up/email", "/sign-in/email", "/request-password-reset", "/reset-password", "/change-password", "/update-user"])
        expect((await post(`/api/auth${pfad}`, body, { cookie: k.cookie })).status, `${pfad} ${JSON.stringify(body)}`).toBeLessThan(500);
    expect(await anmelden(k.email, PASSWORT)).toBe(200);
  });
});
