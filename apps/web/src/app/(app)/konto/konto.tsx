"use client";

import { useState } from "react";
import { Download, KeyRound, LogOut, Trash2 } from "lucide-react";
import { ApiFehler } from "@oldtimer/shared";
import { ausgefuellt, pruefen } from "@oldtimer/shared/anmeldung";
import { fehlerText, useFormular } from "@oldtimer/shared/formular";
import { useApi } from "@oldtimer/shared/hooks";
import { hinweis } from "@oldtimer/shared/hinweis";
import { authClient } from "@/lib/auth-client";
import { Formular } from "@/components/eintraege/gemeinsam";
import { Seitenkopf } from "@/components/seitenkopf";
import { Dialog } from "@/components/ui/dialog";
import { Textfeld } from "@/components/ui/feld";
import { Datenliste, Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Themawahl } from "@/components/ui/themawahl";
import { Stufen } from "./stufen";
import { Fehlerzustand, Skeleton } from "@/components/ui/zustand";

/** Ganzer Seitenwechsel: So bleiben keine Daten des Kontos im Speicher. */
const zurAnmeldung = () => location.assign("/anmelden");

export function Konto() {
  const sitzung = authClient.useSession();
  const [loeschen, setLoeschen] = useState(false);
  const [geht, setGeht] = useState(false);

  async function abmelden() {
    setGeht(true);
    try {
      await pruefen(authClient.signOut());
      zurAnmeldung();
    } catch {
      setGeht(false);
      hinweis("Abmelden hat nicht geklappt. Bitte noch einmal versuchen.", "fehler");
    }
  }

  const nutzer = sitzung.data?.user;
  return (
    <div>
      <Seitenkopf titel="Konto" />
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-4">
          {sitzung.isPending ? <Skeleton className="h-28" /> : !nutzer ? <Fehlerzustand fehler={sitzung.error} erneut={() => sitzung.refetch()} /> : (
            <Karte className="py-2"><Datenliste zeilen={[["Name", nutzer.name], ["E-Mail", <span key="m" className="break-all">{nutzer.email}</span>]]} /></Karte>
          )}
          <Karte>
            <h2 className="mb-3 text-abschnitt">Darstellung</h2>
            <Themawahl />
          </Karte>
          <Knopf art="neben" symbol={LogOut} laedt={geht} onClick={abmelden} className="self-start">Abmelden</Knopf>
        </div>
        <div className="flex flex-col gap-4">
          <Passwort email={nutzer?.email} />
          <Daten />
        </div>
      </div>

      <div className="mt-4"><Stufen /></div>

      <Karte className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-abschnitt">Konto löschen</h2>
          <p className="text-klein text-text2">Alle Fahrzeuge, Fotos und Dokumente gehen dabei verloren.</p>
        </div>
        <Knopf art="neben" symbol={Trash2} onClick={() => setLoeschen(true)} className="text-faellig">Konto löschen</Knopf>
      </Karte>
      <Dialog offen={loeschen} onSchliessen={() => setLoeschen(false)} titel="Konto endgültig löschen?">
        <Loeschen onFertig={() => setLoeschen(false)} />
      </Dialog>
    </div>
  );
}

/** Der Browser lädt die ZIP selbst über einen Link, sie liegt nie im Speicher der Seite. */
function Daten() {
  const api = useApi();
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);

  async function herunterladen() {
    setLaedt(true);
    setFehler(null);
    try {
      // Erst eine kleine Anfrage: Ist die Anmeldung abgelaufen, würde der Link sonst die Fehlermeldung als Datei speichern.
      await api.stufe();
      const link = document.createElement("a");
      link.href = api.exportUrl();
      link.download = "";
      link.click();
      hinweis("Download startet. Bei vielen Fotos dauert es etwas.");
    } catch (e) {
      if (e instanceof ApiFehler && e.status === 401) return location.assign("/anmelden?weiter=/konto");
      setFehler(fehlerText(e));
    }
    setLaedt(false);
  }

  return (
    <Karte>
      <h2 className="text-abschnitt">Deine Daten</h2>
      <p className="mt-1 mb-3 text-text2">Ein ZIP mit allen Fahrzeugen, Einträgen, Fotos und Dokumenten. Das geht in jeder Stufe.</p>
      <Knopf art="neben" symbol={Download} laedt={laedt} onClick={herunterladen}>Alle Daten herunterladen</Knopf>
      {fehler && <p role="alert" className="mt-3 text-klein text-faellig">{fehler}</p>}
    </Karte>
  );
}

function Passwort({ email }: { email?: string }) {
  const [alt, setAlt] = useState(""), [neu, setNeu] = useState("");
  const f = useFormular(async () => {
    ausgefuellt({ passwort: alt, neu });
    // Sonst meldet der Server „zu kurz“ am Feld des alten Passworts.
    if (neu.length < 8) throw new ApiFehler(400, "", { neu: "Das Passwort braucht mindestens 8 Zeichen." });
    await pruefen(authClient.changePassword({ currentPassword: alt, newPassword: neu, revokeOtherSessions: true }));
    setAlt("");
    setNeu("");
    hinweis("Passwort geändert");
  });
  return (
    <Karte>
      <h2 className="mb-3 text-abschnitt">Passwort ändern</h2>
      <form method="post" noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void f.senden(); }}>
        <input type="text" name="username" autoComplete="username" value={email ?? ""} readOnly hidden />
        <Textfeld label="Bisheriges Passwort" type="password" autoComplete="current-password" wert={alt} onWert={setAlt} fehler={f.felder.passwort} />
        <Textfeld label="Neues Passwort" type="password" autoComplete="new-password" hilfe="Mindestens 8 Zeichen. Andere Geräte werden abgemeldet." wert={neu} onWert={setNeu} fehler={f.felder.neu} />
        {f.meldung && <p role="alert" className="text-klein text-faellig">{f.meldung}</p>}
        <Knopf type="submit" symbol={KeyRound} laedt={f.laedt} className="justify-self-start">Passwort ändern</Knopf>
      </form>
    </Karte>
  );
}

function Loeschen({ onFertig }: { onFertig: () => void }) {
  const [passwort, setPasswort] = useState("");
  const f = useFormular(async () => {
    ausgefuellt({ passwort });
    await pruefen(authClient.deleteUser({ password: passwort }));
    zurAnmeldung();
  });
  return (
    <Formular f={f} knopf="Konto endgültig löschen" onFertig={onFertig}>
      <p className="sm:col-span-2">Dein Konto, alle Fahrzeuge, Fotos, Dokumente, Termine und Kosten werden sofort gelöscht. Das lässt sich nicht rückgängig machen.</p>
      <Textfeld className="sm:col-span-2" label="Passwort zur Bestätigung" type="password" autoComplete="current-password" autoFocus wert={passwort} onWert={setPasswort} fehler={f.felder.passwort} />
    </Formular>
  );
}
