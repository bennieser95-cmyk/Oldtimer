import { useState } from "react";
import * as Linking from "expo-linking";
import { AuthSeite, Verweis } from "@/components/auth-seite";
import { Textfeld } from "@/components/ui/feld";
import { ausgefuellt, pruefen } from "@oldtimer/shared/anmeldung";
import { authClient } from "@/lib/auth";
import { useFormular } from "@oldtimer/shared/formular";

export default function PasswortVergessen() {
  const [email, setEmail] = useState(""), [gesendet, setGesendet] = useState(false);
  const f = useFormular(async () => {
    ausgefuellt({ email });
    // Der Link aus der E-Mail öffnet wieder die App.
    await pruefen(authClient.requestPasswordReset({ email: email.trim(), redirectTo: Linking.createURL("/passwort-neu") }));
    setGesendet(true);
  });
  const zurueck = <Verweis href="/anmelden">Zurück zur Anmeldung</Verweis>;
  if (gesendet) return <AuthSeite titel="Schau in dein Postfach" text={`Gibt es ein Konto mit ${email.trim()}, bekommt es einen Link für ein neues Passwort.`} fuss={zurueck} />;
  return (
    <AuthSeite titel="Passwort vergessen" text="Du bekommst einen Link, mit dem du ein neues Passwort setzt." formular={f} knopf="Link anfordern" fuss={zurueck}>
      <Textfeld label="E-Mail" wert={email} onWert={setEmail} fehler={f.felder.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" returnKeyType="go" onSubmitEditing={f.senden} />
    </AuthSeite>
  );
}
