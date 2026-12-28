/**
 * Lokale Mitteilungen zu Terminen. `geplantAus` und `abgleich` sind rein, alles Gerätespezifische
 * wird erst bei Bedarf geladen (im Browser gar nicht).
 */
import { datumText, erinnerungAm, type Fahrzeug, type Termin } from "@oldtimer/shared";

/** iOS behält höchstens 64 geplante Mitteilungen. Etwas Luft lassen. */
export const HOECHSTENS = 60;
const VORSATZ = "termin-";

export type Geplant = { kennung: string; zeit: number; titel: string; text: string; terminId: string; fahrzeugId: string; stand: string };

/** Was geplant sein soll: die nächsten zuerst. */
export function geplantAus(termine: Termin[], fahrzeuge: Pick<Fahrzeug, "id" | "marke" | "modell">[], jetzt = new Date()): Geplant[] {
  return termine
    .flatMap((t) => {
      const am = erinnerungAm(t, jetzt);
      if (!am) return [];
      const f = fahrzeuge.find((x) => x.id === t.fahrzeugId);
      const text = [f && `${f.marke} ${f.modell}`, `${datumText(t.datum)}${t.uhrzeit ? `, ${t.uhrzeit} Uhr` : ""}`, t.ort].filter(Boolean).join(" · ");
      // `stand` erkennt, ob sich an einer schon geplanten Mitteilung etwas geändert hat.
      return [{ kennung: VORSATZ + t.id, zeit: am.getTime(), titel: t.titel, text, terminId: t.id, fahrzeugId: t.fahrzeugId, stand: `${am.getTime()}|${t.titel}|${text}` }];
    })
    .sort((a, b) => a.zeit - b.zeit)
    .slice(0, HOECHSTENS);
}

/** Vergleicht Soll mit dem, was das System schon kennt. Fremde Mitteilungen bleiben unberührt. */
export function abgleich(soll: Geplant[], vorhanden: { kennung: string; stand?: unknown }[]) {
  const gewollt = new Map(soll.map((g) => [g.kennung, g.stand]));
  const da = new Map(vorhanden.map((v) => [v.kennung, v.stand]));
  return {
    streichen: vorhanden.filter((v) => v.kennung.startsWith(VORSATZ) && gewollt.get(v.kennung) !== v.stand).map((v) => v.kennung),
    planen: soll.filter((g) => da.get(g.kennung) !== g.stand),
  };
}

type Mitteilungen = typeof import("expo-notifications");
let modul: Mitteilungen | null | undefined;

/** null im Browser oder wenn das Modul nicht lädt. Erst hier laden, damit nichts beim Import abstürzen kann. */
export function mitteilungen(): Mitteilungen | null {
  if (modul !== undefined) return modul;
  modul = null;
  try {
    const { Platform } = require("react-native") as typeof import("react-native");
    if (Platform.OS === "web") return modul;
    const n = require("expo-notifications") as Mitteilungen;
    // Auch bei offener App anzeigen.
    n.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
    // Android fragt erst um Erlaubnis, wenn es einen Kanal gibt.
    if (Platform.OS === "android") void n.setNotificationChannelAsync("termine", { name: "Termine", importance: n.AndroidImportance.DEFAULT }).catch(() => {});
    modul = n;
  } catch (e) {
    console.warn("Mitteilungen sind hier nicht verfügbar.", e);
  }
  return modul;
}

/** Fragt beim ersten Mal nach. false, wenn abgelehnt. Im Browser true, dort gibt es nichts zu erlauben. */
export async function erlaubnisHolen(): Promise<boolean> {
  const n = mitteilungen();
  if (!n) return true;
  try {
    let stand = await n.getPermissionsAsync();
    if (!stand.granted && stand.canAskAgain) {
      stand = await n.requestPermissionsAsync();
      // Jetzt erst darf geplant werden, auch für Termine, die schon länger bestehen.
      if (stand.granted) void erneutAbgleichen();
    }
    return stand.granted;
  } catch {
    return false;
  }
}

// Nacheinander, sonst planen zwei Läufe dasselbe doppelt oder ein alter überholt das Abmelden.
let schlange: Promise<unknown> = Promise.resolve();
function nacheinander(tun: (n: Mitteilungen) => Promise<void>) {
  const n = mitteilungen();
  if (!n) return Promise.resolve();
  return (schlange = schlange.then(() => tun(n)).catch((e) => console.warn("Erinnerungen abgleichen:", e)));
}

let letzte: [Termin[], Fahrzeug[]] | null = null;
/** Mit den zuletzt bekannten Daten, z. B. nach erteilter Erlaubnis. */
export const erneutAbgleichen = () => (letzte ? erinnerungenAbgleichen(...letzte) : Promise.resolve());

export function erinnerungenAbgleichen(termine: Termin[], fahrzeuge: Fahrzeug[]) {
  letzte = [termine, fahrzeuge];
  return nacheinander(async (n) => {
    if (!(await n.getPermissionsAsync()).granted) return;
    const alle = await n.getAllScheduledNotificationsAsync();
    const { streichen, planen } = abgleich(geplantAus(termine, fahrzeuge), alle.map((m) => ({ kennung: m.identifier, stand: m.content.data?.stand })));
    for (const k of streichen) await n.cancelScheduledNotificationAsync(k);
    for (const g of planen)
      await n.scheduleNotificationAsync({
        identifier: g.kennung,
        content: { title: g.titel, body: g.text, sound: true, data: { terminId: g.terminId, fahrzeugId: g.fahrzeugId, stand: g.stand } },
        trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: g.zeit, channelId: "termine" },
      });
  });
}

export function erinnerungenStreichen() {
  letzte = null;
  return nacheinander((n) => n.cancelAllScheduledNotificationsAsync());
}
