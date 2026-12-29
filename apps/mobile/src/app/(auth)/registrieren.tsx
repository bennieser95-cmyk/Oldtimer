import { useState } from "react";
import { AuthSeite, Verweis } from "@/components/auth-seite";
import { Textfeld } from "@/components/ui/feld";
import { MAX_NAME, ausgefuellt, pruefen } from "@oldtimer/shared/anmeldung";
import { authClient } from "@/lib/auth";
import { useFormular } from "@oldtimer/shared/formular";

export default function Registrieren() {
  const [name, setName] = useState(""), [email, setEmail] = useState(""), [passwort, setPasswort] = useState("");
  const f = useFormular(async () => {
    ausgefuellt({ name, email, passwort });
    await pruefen(authClient.signUp.email({ name: name.trim(), email: email.trim(), password: passwort }));
  });
  return (
    <AuthSeite titel="Konto anlegen" text="Danach legst du dein erstes Fahrzeug an." formular={f} knopf="Konto anlegen" fuss={<Verweis href="/anmelden" vor="Schon ein Konto?">Anmelden</Verweis>}>
      <Textfeld label="Name" maxLength={MAX_NAME} wert={name} onWert={setName} fehler={f.felder.name} autoComplete="name" textContentType="name" returnKeyType="next" />
      <Textfeld label="E-Mail" wert={email} onWert={setEmail} fehler={f.felder.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" returnKeyType="next" />
      <Textfeld label="Passwort" passwort hilfe="Mindestens 8 Zeichen" wert={passwort} onWert={setPasswort} fehler={f.felder.passwort} autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={f.senden} />
    </AuthSeite>
  );
}
