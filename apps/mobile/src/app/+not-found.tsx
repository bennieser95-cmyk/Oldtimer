import { useRouter } from "expo-router";
import { House, SearchX } from "lucide-react-native";
import { Bildschirm } from "@/components/bildschirm";
import { Knopf } from "@/components/ui/knopf";
import { Leerzustand } from "@/components/ui/zustand";

export default function NichtGefunden() {
  const router = useRouter();
  return (
    <Bildschirm>
      <Leerzustand symbol={SearchX} titel="Seite nicht gefunden" text="Unter dieser Adresse gibt es nichts."
        aktion={<Knopf symbol={House} onPress={() => router.replace("/")}>Zur Startseite</Knopf>} />
    </Bildschirm>
  );
}
