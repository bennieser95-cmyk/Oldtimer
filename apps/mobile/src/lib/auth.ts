import { expoClient, getCookie, storageAdapter } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { apiErstellen } from "@oldtimer/shared";
import { fetchMitFrist } from "@oldtimer/shared/anmeldung";
import { SERVER } from "./server";

const WEB = Platform.OS === "web";
const VORSATZ = "oldtimergarage";

/** Im Browser verwaltet der Browser das Cookie selbst, dort gibt es keinen SecureStore. */
export const authClient = createAuthClient({
  baseURL: SERVER,
  // Auch die Anmeldung wartet nicht ewig auf den Server. Cookie-Kopf und „omit“ des Expo-Plugins kommen weiter mit.
  fetchOptions: { customFetchImpl: fetchMitFrist },
  plugins: WEB ? [] : [expoClient({ scheme: "oldtimergarage", storagePrefix: VORSATZ, storage: SecureStore })],
});

// authClient.getCookie() ist asynchron, Kopfzeilen für Schnittstelle und Bilder brauchen den Wert sofort.
const speicher = storageAdapter(SecureStore);
const cookie = () => getCookie(speicher.getItem(`${VORSATZ}_cookie`));

export const api = apiErstellen({
  basis: SERVER,
  kopf: WEB ? undefined : () => ({ cookie: cookie() }),
  // „omit“: Sonst hängt iOS zusätzlich ein eigenes, vielleicht altes Cookie an.
  credentials: WEB ? "include" : "omit",
});
