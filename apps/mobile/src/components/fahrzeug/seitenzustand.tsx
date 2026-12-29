import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { Fahrzeug } from "@oldtimer/shared";
import { useFahrzeug } from "@oldtimer/shared/hooks";
import { Bildschirm, Kopf, Spalten } from "@/components/bildschirm";
import { Fehlerzustand, Skeleton } from "@/components/ui/zustand";

/** Laden und Fehler für die Seiten zu einem Fahrzeug. */
export function MitFahrzeug({ id, titel, children }: { id: string; titel: string; children: (f: Fahrzeug, neuLaden: () => Promise<unknown>) => ReactNode }) {
  const q = useFahrzeug(id);
  if (q.data) return children(q.data, q.refetch);
  return (
    <Bildschirm kopf={<Kopf titel={titel} zurueck />}>
      {q.isError ? <Fehlerzustand fehler={q.error} erneut={q.refetch} /> : <Spalten links={<Skeleton style={s.foto} />} rechts={<Skeleton style={s.karte} />} />}
    </Bildschirm>
  );
}

/** Listen bleiben auf breiten Fenstern schmal genug zum Lesen. */
export function Lesebreite({ children }: { children: ReactNode }) {
  return <View style={s.lesen}>{children}</View>;
}

const s = StyleSheet.create({
  foto: { aspectRatio: 16 / 11 },
  karte: { height: 180 },
  lesen: { width: "100%", maxWidth: 720, alignSelf: "center", gap: 16 },
});
