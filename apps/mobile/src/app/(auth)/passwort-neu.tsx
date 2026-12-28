import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { AuthSeite, Verweis } from "@/components/auth-seite";
import { Textfeld } from "@/components/ui/feld";
import { ausgefuellt, pruefen } from "@oldtimer/shared/anmeldung";
import { authClient } from "@/lib/auth";
import { useFormular } from "@oldtimer/shared/formular";

export default function PasswortNeu() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [passwort, setPasswort] = useState(""), [fertig, setFertig] = useState(false);
  const f = useFormular(async () => {
    ausgefuellt({ passwort });
    await pruefen(authClient.resetPassword({ newPassword: passwort, token: token! }));
    setFertig(true);
  });
  if (fertig) return <AuthSeite titel="Passwort geändert" text="Melde dich jetzt mit dem neuen Passwort an." fuss={<Verweis href="/anmelden">Zur Anmeldung</Verweis>} />;
  if (!token) return <AuthSeite titel="Link ungültig" text="Der Link ist abgelaufen oder unvollständig. Fordere einen neuen an." fuss={<Verweis href="/passwort-vergessen">Neuen Link anfordern</Verweis>} />;
  return (
    <AuthSeite titel="Neues Passwort" text="Wähle ein Passwort, das du nur hier benutzt." formular={f} knopf="Passwort speichern" fuss={<Verweis href="/anmelden">Zurück zur Anmeldung</Verweis>}>
      <Textfeld label="Neues Passwort" passwort hilfe="Mindestens 8 Zeichen" wert={passwort} onWert={setPasswort} fehler={f.felder.passwort} autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={f.senden} />
    </AuthSeite>
  );
}
