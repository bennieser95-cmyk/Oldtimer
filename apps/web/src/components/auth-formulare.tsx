"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, MailCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { ausgefuellt, MAX_NAME, pruefen } from "@oldtimer/shared/anmeldung";
import { useFormular } from "@oldtimer/shared/formular";
import { Knopf, KnopfLink } from "./ui/knopf";
import { Textfeld } from "./ui/feld";
import { SchiebeKnopf } from "./ui/schiebeknopf";

const VERWEIS = "font-semibold text-text underline decoration-linie decoration-2 underline-offset-4 transition-colors hover:decoration-text";

function Rahmen({ titel, text, formular, knopf, schieben, children, fuss }: { titel: string; text: string; formular: ReturnType<typeof useFormular>; knopf: string; /** Text für den Schieber. Ohne ihn erscheint ein normaler Knopf. */ schieben?: { text: string; fertig: boolean }; children: ReactNode; fuss: ReactNode }) {
  return (
    <>
      <h1 className="text-anzeige">{titel}</h1>
      <p className="mt-2 mb-8 text-text2">{text}</p>
      {/* method="post": Ohne JavaScript landet das Passwort sonst in der Adresszeile. */}
      <form method="post" noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void formular.senden(); }}>
        {children}
        {formular.meldung && <p role="alert" className="text-klein font-medium text-faellig">{formular.meldung}</p>}
        {schieben
          ? <SchiebeKnopf label={knopf} symbol={KeyRound} laedt={formular.laedt} fertig={schieben.fertig} className="mt-2 w-full">{schieben.text}</SchiebeKnopf>
          : <Knopf type="submit" art="pille" symbol={KeyRound} laedt={formular.laedt} className="mt-2 w-full">{knopf}</Knopf>}
      </form>
      <p className="mt-8 text-klein text-text2">{fuss}</p>
    </>
  );
}

/** Nur Ziele auf der eigenen Seite, sonst könnte ein fremder Link nach der Anmeldung woanders hinführen. */
function sicheresZiel(weiter?: string) {
  try {
    const u = new URL(weiter ?? "/start", location.origin);
    return u.origin === location.origin && !u.pathname.startsWith("//") ? u.pathname + u.search : "/start";
  } catch {
    return "/start";
  }
}

function useNachAnmeldung(weiter?: string) {
  const router = useRouter(), abfragen = useQueryClient();
  return () => {
    abfragen.clear(); // Daten eines vorher angemeldeten Kontos entfernen
    router.replace(sicheresZiel(weiter));
  };
}

export function Anmelden({ weiter }: { weiter?: string }) {
  const [email, setEmail] = useState(""), [passwort, setPasswort] = useState("");
  const [angemeldet, setAngemeldet] = useState(false); // Schieber bleibt rechts, bis die nächste Seite da ist
  const fertig = useNachAnmeldung(weiter);
  const f = useFormular(async () => {
    ausgefuellt({ email, passwort });
    await pruefen(authClient.signIn.email({ email: email.trim(), password: passwort }));
    setAngemeldet(true);
    fertig();
  });
  return (
    <Rahmen titel="Willkommen zurück" text="Melde dich an, um deine Garage zu öffnen." formular={f} knopf="Anmelden" schieben={{ text: "Zum Anmelden schieben", fertig: angemeldet }} fuss={<>Noch kein Konto? <Link href="/registrieren" className={VERWEIS}>Konto anlegen</Link></>}>
      <Textfeld label="E-Mail" type="email" autoComplete="email" required wert={email} onWert={setEmail} fehler={f.felder.email} />
      <Textfeld label="Passwort" type="password" autoComplete="current-password" required wert={passwort} onWert={setPasswort} fehler={f.felder.passwort} />
      <Link href="/passwort-vergessen" className={`${VERWEIS} justify-self-start py-1 text-klein`}>Passwort vergessen?</Link>
    </Rahmen>
  );
}

export function Registrieren() {
  const [name, setName] = useState(""), [email, setEmail] = useState(""), [passwort, setPasswort] = useState("");
  const fertig = useNachAnmeldung();
  const f = useFormular(async () => {
    ausgefuellt({ name, email, passwort });
    await pruefen(authClient.signUp.email({ name: name.trim(), email: email.trim(), password: passwort }));
    fertig();
  });
  return (
    <Rahmen titel="Konto anlegen" text="Danach legst du dein erstes Fahrzeug an." formular={f} knopf="Konto anlegen" fuss={<>Schon ein Konto? <Link href="/anmelden" className={VERWEIS}>Anmelden</Link></>}>
      <Textfeld label="Name" autoComplete="name" required maxLength={MAX_NAME} wert={name} onWert={setName} fehler={f.felder.name} />
      <Textfeld label="E-Mail" type="email" autoComplete="email" required wert={email} onWert={setEmail} fehler={f.felder.email} />
      <Textfeld label="Passwort" type="password" autoComplete="new-password" required hilfe="Mindestens 8 Zeichen" wert={passwort} onWert={setPasswort} fehler={f.felder.passwort} />
    </Rahmen>
  );
}

export function PasswortVergessen() {
  const [email, setEmail] = useState(""), [gesendet, setGesendet] = useState(false);
  const f = useFormular(async () => {
    ausgefuellt({ email });
    await pruefen(authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/passwort-neu" }));
    setGesendet(true);
  });
  if (gesendet)
    return (
      <div role="status">
        <span className="mb-6 grid size-14 place-items-center rounded-pille bg-akzent text-auf-akzent"><MailCheck className="size-6" aria-hidden="true" /></span>
        <h1 className="text-anzeige">Schau in dein Postfach</h1>
        <p className="mt-2 mb-8 text-text2">Gibt es ein Konto mit {email.trim()}, bekommt es einen Link für ein neues Passwort.</p>
        <KnopfLink href="/anmelden" art="neben">Zur Anmeldung</KnopfLink>
      </div>
    );
  return (
    <Rahmen titel="Passwort vergessen" text="Du bekommst einen Link, mit dem du ein neues Passwort setzt." formular={f} knopf="Link anfordern" fuss={<Link href="/anmelden" className={VERWEIS}>Zurück zur Anmeldung</Link>}>
      <Textfeld label="E-Mail" type="email" autoComplete="email" required wert={email} onWert={setEmail} fehler={f.felder.email} />
    </Rahmen>
  );
}

export function PasswortNeu({ token }: { token?: string }) {
  const [passwort, setPasswort] = useState(""), [fertig, setFertig] = useState(false);
  const f = useFormular(async () => {
    ausgefuellt({ passwort });
    await pruefen(authClient.resetPassword({ newPassword: passwort, token: token! }));
    setFertig(true);
  });
  if (fertig || !token)
    return (
      <div role="status">
        <h1 className="text-anzeige">{fertig ? "Passwort geändert" : "Link ungültig"}</h1>
        <p className="mt-2 mb-8 text-text2">{fertig ? "Melde dich jetzt mit dem neuen Passwort an." : "Der Link ist abgelaufen oder unvollständig. Fordere einen neuen an."}</p>
        <KnopfLink href={fertig ? "/anmelden" : "/passwort-vergessen"}>{fertig ? "Zur Anmeldung" : "Neuen Link anfordern"}</KnopfLink>
      </div>
    );
  return (
    <Rahmen titel="Neues Passwort" text="Wähle ein Passwort, das du nur hier benutzt." formular={f} knopf="Passwort speichern" fuss={<Link href="/anmelden" className={VERWEIS}>Zurück zur Anmeldung</Link>}>
      <Textfeld label="Neues Passwort" type="password" autoComplete="new-password" required hilfe="Mindestens 8 Zeichen" wert={passwort} onWert={setPasswort} fehler={f.felder.passwort} />
    </Rahmen>
  );
}
