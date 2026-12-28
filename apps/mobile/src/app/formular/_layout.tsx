import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";

/** Alle Formulare, von unten eingeblendet. Eigener SafeAreaProvider: Auf dem iPhone beginnt das Blatt unter der Statusleiste. */
export default function FormularLayout() {
  return <SafeAreaProvider><Stack screenOptions={{ headerShown: false }} /></SafeAreaProvider>;
}
