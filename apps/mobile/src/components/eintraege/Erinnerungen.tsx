import { useEffect } from "react";
import { AppState } from "react-native";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { useFahrzeuge, useTermine } from "@oldtimer/shared/hooks";
import { authClient } from "@/lib/auth";
import { erinnerungenAbgleichen, erinnerungenStreichen, erneutAbgleichen, mitteilungen } from "@/lib/erinnerungen";
import { dateienLeeren } from "@/lib/mappe";

/** Sitzt einmal in der Wurzel und zeigt nichts: gleicht Mitteilungen ab und räumt beim Abmelden auf. */
export function Erinnerungen() {
  const { data: sitzung, isPending, error } = authClient.useSession();
  const angemeldet = !!sitzung;
  // Ohne Antwort vom Server (error) nichts wegwerfen.
  const abgemeldet = !sitzung && !isPending && !error;

  useEffect(() => {
    if (!abgemeldet) return;
    void erinnerungenStreichen();
    dateienLeeren();
    void Image.clearMemoryCache();
    void Image.clearDiskCache();
  }, [abgemeldet]);

  return angemeldet ? <Abgleich /> : null;
}

function Abgleich() {
  // Jede Änderung lädt die Listen neu, damit läuft auch der Abgleich.
  const termine = useTermine().data, fahrzeuge = useFahrzeuge().data;
  useEffect(() => {
    if (termine && fahrzeuge) void erinnerungenAbgleichen(termine, fahrzeuge);
  }, [termine, fahrzeuge]);
  // Zurück in der App: vielleicht wurde die Erlaubnis in den Einstellungen erteilt oder ein Platz ist frei geworden.
  useEffect(() => {
    const abo = AppState.addEventListener("change", (stand) => { if (stand === "active") void erneutAbgleichen(); });
    return () => abo.remove();
  }, []);
  return mitteilungen() ? <Antippen /> : null;
}

/** Ein Tipp auf die Mitteilung öffnet den Termin, auch beim Kaltstart. */
function Antippen() {
  const router = useRouter();
  const n = mitteilungen()!;
  const antwort = n.useLastNotificationResponse();
  useEffect(() => {
    const daten = antwort?.notification.request.content.data;
    if (typeof daten?.terminId !== "string") return;
    n.clearLastNotificationResponse();
    router.push({ pathname: "/formular/termin", params: { id: daten.terminId, fahrzeugId: String(daten.fahrzeugId) } });
  }, [antwort, n, router]);
  return null;
}
