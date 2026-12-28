import { Stack } from "expo-router";

/** Seiten zu einem Fahrzeug, über den Tabs. Hier liegt z. B. [id]/index.tsx. */
export default function FahrzeugLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
