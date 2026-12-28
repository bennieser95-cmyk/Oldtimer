import { useState } from "react";
import { AuthSeite, Verweis } from "@/components/auth-seite";
import { Textfeld } from "@/components/ui/feld";
import { ausgefuellt, pruefen } from "@oldtimer/shared/anmeldung";
import { authClient } from "@/lib/auth";
import { useFormular } from "@oldtimer/shared/formular";

export default function Anmelden() {
  const [email, setEmail] = useState(""), [passwort, setPasswort] = useState("");
  // Nach Erfolg meldet useSession die Sitzung und die Wurzel zeigt die Tabs.
  const f = useFormular(async () => {
    ausgefuellt({ email, passwort });
    await pruefen(authClient.signIn.email({ email: email.trim(), password: passwort }));
  });
  return (
    <AuthSeite titel="Willkommen zurück" text="Melde dich an, um deine Garage zu öffnen." formular={f} knopf="Anmelden" schieben="Zum Anmelden schieben" fuss={<Verweis href="/registrieren" vor="Noch kein Konto?">Konto anlegen</Verweis>}>
      <Textfeld label="E-Mail" wert={email} onWert={setEmail} fehler={f.felder.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" returnKeyType="next" />
      <Textfeld label="Passwort" passwort wert={passwort} onWert={setPasswort} fehler={f.felder.passwort} autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={f.senden} />
      <Verweis href="/passwort-vergessen">Passwort vergessen?</Verweis>
    </AuthSeite>
  );
}
