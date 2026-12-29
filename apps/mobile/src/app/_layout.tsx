import { useEffect, useState } from "react";
import { Stack, DefaultTheme, ThemeProvider } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { AppState, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider, focusManager } from "@tanstack/react-query";
import { ApiFehler } from "@oldtimer/shared";
import { ApiProvider } from "@oldtimer/shared/hooks";
import { Erinnerungen } from "@/components/eintraege/Erinnerungen";
import { Hinweise } from "@/components/ui/hinweis";
import { Fehlerzustand, Skeleton } from "@/components/ui/zustand";
import { api, authClient } from "@/lib/auth";
import { RAND } from "@/lib/masse";
import { useDunkel, useFarben, useThema } from "@/lib/thema";

void SplashScreen.preventAutoHideAsync();

// React Query hört von selbst nur auf den Browser: so lädt es auch nach der Rückkehr in die App neu.
if (Platform.OS !== "web") AppState.addEventListener("change", (stand) => focusManager.setFocused(stand === "active"));

/** Sitzung abgelaufen: abmelden, dann zeigt der Schutz unten von selbst die Anmeldung. */
function beiFehler(e: unknown) {
  if (e instanceof ApiFehler && e.status === 401) void authClient.signOut();
}

const abfragen = new QueryClient({
  queryCache: new QueryCache({ onError: beiFehler }),
  mutationCache: new MutationCache({ onError: beiFehler }),
  defaultOptions: {
    // „always“: Ohne Netz sofort die Fehlermeldung, nichts wird zurückgehalten und später heimlich gesendet.
    mutations: { networkMode: "always" },
    queries: {
      networkMode: "always",
      staleTime: 30_000,
      // Abgelehnte Anfragen werden beim zweiten Mal nicht richtiger.
      retry: (n, e) => n < 2 && !(e instanceof ApiFehler && e.status >= 400 && e.status < 500),
    },
  },
});

export default function Wurzel() {
  const [schriften, schriftFehler] = useFonts({
    "PlusJakartaSans-400": require("@/assets/fonts/PlusJakartaSans-400.ttf"),
    "PlusJakartaSans-500": require("@/assets/fonts/PlusJakartaSans-500.ttf"),
    "PlusJakartaSans-600": require("@/assets/fonts/PlusJakartaSans-600.ttf"),
    "PlusJakartaSans-700": require("@/assets/fonts/PlusJakartaSans-700.ttf"),
  });
  const [thema] = useThema(), dunkel = useDunkel(), f = useFarben();
  const { data: sitzung, isPending, error, refetch } = authClient.useSession();
  const nutzer = sitzung?.user.id;

  // Einmal bereit, immer bereit: Späteres Nachladen der Sitzung darf keine offenen Eingaben wegwerfen.
  const [bereit, setBereit] = useState(false);
  // Antwortet der Server beim Start nicht, ist offen, ob jemand angemeldet ist: Meldung statt Anmeldung.
  // Nur beim Start: Spätere Fehler dürfen keine offenen Eingaben wegwerfen.
  const [ohneAntwort, setOhneAntwort] = useState(false);
  if (!bereit && (schriften || schriftFehler) && thema && (sitzung || !isPending)) {
    setBereit(true);
    setOhneAntwort(!sitzung && !!error);
  }
  if (ohneAntwort && (sitzung || (!isPending && !error))) setOhneAntwort(false);
  useEffect(() => { if (bereit) SplashScreen.hide(); }, [bereit]);

  // Beim Kontowechsel keine Daten des vorigen Kontos zeigen.
  useEffect(() => () => abfragen.clear(), [nutzer]);

  if (!bereit) return null;
  if (ohneAntwort)
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: RAND, backgroundColor: f.hintergrund }}>
        <StatusBar style={dunkel ? "light" : "dark"} />
        {isPending ? <Skeleton style={{ height: 260 }} /> : <Fehlerzustand fehler={error} erneut={() => refetch()} />}
      </View>
    );
  return (
    <GestureHandlerRootView>
    <ThemeProvider value={{ ...DefaultTheme, dark: dunkel, colors: { ...DefaultTheme.colors, background: f.hintergrund, card: f.flaeche, text: f.text, border: f.linie, primary: f.text } }}>
      <QueryClientProvider client={abfragen}>
        <ApiProvider api={api}>
          <StatusBar style={dunkel ? "light" : "dark"} />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={!!nutzer} redirectTo="(auth)">
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="fahrzeug" />
              <Stack.Screen name="stufen" />
              <Stack.Screen name="formular" options={{ presentation: "modal" }} />
            </Stack.Protected>
            <Stack.Protected guard={!nutzer} redirectTo="(tabs)">
              <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
            </Stack.Protected>
          </Stack>
          <Erinnerungen />
          <Hinweise />
        </ApiProvider>
      </QueryClientProvider>
    </ThemeProvider>
    </GestureHandlerRootView>
  );
}
