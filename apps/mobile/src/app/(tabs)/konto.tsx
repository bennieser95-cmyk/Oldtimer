import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Download, KeyRound, LogOut, Trash2 } from "lucide-react-native";
import { Bildschirm, Kopf, Spalten } from "@/components/bildschirm";
import { Blatt } from "@/components/ui/blatt";
import { Textfeld } from "@/components/ui/feld";
import { Abschnittstitel, Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Themawahl } from "@/components/ui/themawahl";
import { Txt } from "@/components/ui/txt";
import { ApiFehler } from "@oldtimer/shared";
import { useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { ausgefuellt, pruefen } from "@oldtimer/shared/anmeldung";
import { useApi, useStufe } from "@oldtimer/shared/hooks";
import { heuteIso } from "@oldtimer/shared";
import { STUFENNAME, stufenEnde } from "@/components/eintraege/stufe";
import { Fehlerzustand, Skeleton } from "@/components/ui/zustand";
import { authClient } from "@/lib/auth";
import { dateiOeffnen } from "@/lib/mappe";

export default function Konto() {
  const { data: sitzung } = authClient.useSession();
  const abmelden = useFormular(() => pruefen(authClient.signOut()));
  const [offen, setOffen] = useState<"passwort" | "loeschen" | null>(null);
  const zu = () => setOffen(null);
  return (
    <Bildschirm kopf={<Kopf titel="Konto" />} mitLeiste>
      <Spalten
        links={<>
          <Karte>
            <Txt art="abschnitt" ueberschrift numberOfLines={2}>{sitzung?.user.name}</Txt>
            <Txt farbe="text2">{sitzung?.user.email}</Txt>
          </Karte>
          <StufenKarte />
          <ExportKarte />
        </>}
        rechts={<>
          <Karte>
            <Abschnittstitel>Darstellung</Abschnittstitel>
            <Themawahl />
          </Karte>
          <Knopf art="neben" symbol={KeyRound} onPress={() => setOffen("passwort")}>Passwort ändern</Knopf>
          <Knopf art="neben" symbol={LogOut} laedt={abmelden.laedt} onPress={abmelden.senden}>Abmelden</Knopf>
          {abmelden.meldung && <Txt art="klein" farbe="faellig">{abmelden.meldung}</Txt>}
          <Knopf art="still" symbol={Trash2} onPress={() => setOffen("loeschen")} style={s.unten}>Konto löschen</Knopf>
        </>}
      />

      {/* Inhalt nur bei offenem Blatt, damit keine Passwörter stehen bleiben. */}
      <Blatt offen={offen === "passwort"} onSchliessen={zu} titel="Passwort ändern" eingabe>
        {offen === "passwort" && <PasswortAendern schliessen={zu} />}
      </Blatt>
      <Blatt offen={offen === "loeschen"} onSchliessen={zu} titel="Konto löschen?" eingabe>
        {offen === "loeschen" && <KontoLoeschen schliessen={zu} />}
      </Blatt>
    </Bildschirm>
  );
}

function StufenKarte() {
  const router = useRouter(), q = useStufe();
  if (q.isPending) return <Skeleton style={s.stufe} />;
  if (!q.data) return <Fehlerzustand fehler={q.error} erneut={q.refetch} />;
  const ende = stufenEnde(q.data);
  return (
    <Karte style={s.karte}>
      <View>
        <Txt art="klein" farbe="text2">Deine Stufe</Txt>
        <Txt art="abschnitt" ueberschrift>{STUFENNAME[q.data.art]}</Txt>
        {ende && <Txt art="klein" farbe="text2">{ende}</Txt>}
      </View>
      <Knopf art="neben" onPress={() => router.push("/stufen")}>Stufen ansehen</Knopf>
    </Karte>
  );
}

function ExportKarte() {
  const api = useApi();
  const f = useFormular(() => dateiOeffnen(api.exportUrl(), "export", `Oldtimer Garage Export ${heuteIso()}`, "application/zip"));
  return (
    <Karte style={s.karte}>
      <Txt art="abschnitt" ueberschrift>Deine Daten</Txt>
      <Txt art="klein" farbe="text2">Eine ZIP-Datei mit allen Einträgen als Tabellen, Fotos, Dokumenten und Fahrzeugmappen. Das geht in jeder Stufe.</Txt>
      <Knopf art="neben" symbol={Download} laedt={f.laedt} onPress={f.senden}>Alle Daten herunterladen</Knopf>
      {f.laedt && <Txt art="klein" farbe="text2" accessibilityLiveRegion="polite">Die Datei wird zusammengestellt …</Txt>}
      {f.meldung && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive">{f.meldung}</Txt>}
    </Karte>
  );
}

function PasswortAendern({ schliessen }: { schliessen: () => void }) {
  const [alt, setAlt] = useState(""), [neu, setNeu] = useState("");
  const f = useFormular(async () => {
    ausgefuellt({ alt, neu });
    // Vorab prüfen: `pruefen` meldet die Länge am selben Feld wie ein falsches altes Passwort.
    if (neu.length < 8) throw new ApiFehler(400, "", { neu: "Das Passwort braucht mindestens 8 Zeichen." });
    await pruefen(authClient.changePassword({ currentPassword: alt, newPassword: neu, revokeOtherSessions: true }));
    hinweis("Passwort geändert");
    schliessen();
  });
  return (
    <View style={s.blatt}>
      <Textfeld label="Bisheriges Passwort" passwort wert={alt} onWert={setAlt} fehler={f.felder.alt ?? f.felder.passwort} autoComplete="current-password" textContentType="password" />
      <Textfeld label="Neues Passwort" passwort hilfe="Mindestens 8 Zeichen. Andere Geräte werden abgemeldet." wert={neu} onWert={setNeu} fehler={f.felder.neu} autoComplete="new-password" textContentType="newPassword" onSubmitEditing={f.senden} />
      {f.meldung && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive">{f.meldung}</Txt>}
      <Knopf laedt={f.laedt} onPress={f.senden}>Passwort speichern</Knopf>
    </View>
  );
}

function KontoLoeschen({ schliessen }: { schliessen: () => void }) {
  const [passwort, setPasswort] = useState("");
  const f = useFormular(async () => {
    ausgefuellt({ passwort });
    await pruefen(authClient.deleteUser({ password: passwort }));
    hinweis("Konto gelöscht");
    // Räumt Cookie und Sitzung auf dem Gerät weg. Der Schutz in _layout zeigt dann die Anmeldung.
    await authClient.signOut().catch(() => {});
  });
  return (
    <View style={s.blatt}>
      <Txt farbe="text2">Dein Konto, alle Fahrzeuge, Fotos, Dokumente und Einträge werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.</Txt>
      <Textfeld label="Passwort" passwort wert={passwort} onWert={setPasswort} fehler={f.felder.passwort} autoComplete="current-password" textContentType="password" />
      {f.meldung && <Txt art="klein" farbe="faellig" accessibilityLiveRegion="assertive">{f.meldung}</Txt>}
      <Knopf art="gefahr" symbol={Trash2} laedt={f.laedt} onPress={f.senden}>Konto endgültig löschen</Knopf>
      <Knopf art="neben" onPress={schliessen}>Abbrechen</Knopf>
    </View>
  );
}

const s = StyleSheet.create({ blatt: { gap: 12, paddingBottom: 4 }, unten: { marginTop: 24 }, karte: { gap: 12 }, stufe: { height: 150 } });
