import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react-native";
import { Bildschirm, Kopf } from "@/components/bildschirm";
import { TerminListe } from "@/components/eintraege/TerminListe";
import { Knopf } from "@/components/ui/knopf";
import { useNeu } from "@/lib/grenze";

export default function Termine() {
  const router = useRouter(), qc = useQueryClient(), neu = useNeu();
  return (
    <Bildschirm mitLeiste neuLaden={() => qc.invalidateQueries({ queryKey: ["daten"] })}>
      <Kopf titel="Termine" aktionen={<Knopf symbol={Plus} nurSymbol onPress={() => neu.eintrag(undefined, () => router.push("/formular/termin"))}>Termin anlegen</Knopf>} />
      <TerminListe />
    </Bildschirm>
  );
}
