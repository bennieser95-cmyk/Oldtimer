import { Tabs } from "expo-router";
import { Leiste } from "@/components/leiste";

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(p) => <Leiste {...p} />}>
      <Tabs.Screen name="index" options={{ title: "Start" }} />
      <Tabs.Screen name="garage" options={{ title: "Garage" }} />
      <Tabs.Screen name="termine" options={{ title: "Termine" }} />
      <Tabs.Screen name="kosten" options={{ title: "Kosten" }} />
      <Tabs.Screen name="konto" options={{ title: "Konto" }} />
    </Tabs>
  );
}
