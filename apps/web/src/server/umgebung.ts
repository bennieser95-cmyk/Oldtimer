/**
 * Lokalbetrieb: http ohne TLS, Zugriff über WLAN-Adressen, Expo Go und die Expo-Browserfassung.
 * Setzen die Startskripte (scripts/lokal.ts). Auf einem echten Server bleibt die Variable leer,
 * auch NODE_ENV schaltet hier nichts frei.
 */
export const LOKAL = process.env.LOKALBETRIEB === "1";
