import Constants from "expo-constants";
import { Platform } from "react-native";

/** Ohne Einstellung der Rechner, von dem Expo die App lädt, mit Port 3000. */
function adresse() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
  // Im Browser derselbe Rechnername wie in der Adresszeile, sonst schickt er das Cookie nicht mit.
  const rechner = Platform.OS === "web" ? globalThis.location?.hostname : Constants.expoConfig?.hostUri?.split(":")[0];
  return `http://${rechner ?? "localhost"}:3000`;
}

export const SERVER = adresse();
