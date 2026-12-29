import { useLocalSearchParams, useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react-native";
import { Bildschirm, Kopf } from "@/components/bildschirm";
import { TerminListe } from "@/components/eintraege/TerminListe";
import { Knopf } from "@/components/ui/knopf";
import { useNeu } from "@/lib/grenze";

export default function FahrzeugTermine() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter(), qc = useQueryClient(), neu = useNeu();
  return (
    <Bildschirm kopf={<Kopf titel="Termine" zurueck aktionen={<Knopf symbol={Plus} nurSymbol onPress={() => neu.eintrag(id, () => router.push({ pathname: "/formular/termin", params: { fahrzeugId: id } }))}>Termin anlegen</Knopf>} />} neuLaden={() => qc.invalidateQueries({ queryKey: ["daten"] })}>
      <TerminListe fahrzeugId={id} />
    </Bildschirm>
  );
}
