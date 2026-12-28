import { useRef, useState } from "react";
import { fehlerText } from "@oldtimer/shared/formular";
import { useBildHochladen } from "@oldtimer/shared/hooks";
import { alsJpeg, type Foto } from "@/lib/bildauswahl";

/** Lädt nacheinander hoch. Ein kaputtes Bild hält die anderen nicht auf. */
export function useHochladen() {
  const hochladen = useBildHochladen();
  const [stand, setStand] = useState<{ nr: number; gesamt: number } | null>(null);
  const laeuft = useRef(false);

  async function alle(id: string, fotos: Foto[]) {
    const fehler: string[] = [];
    if (laeuft.current) return fehler;
    laeuft.current = true;
    for (const [i, foto] of fotos.entries()) {
      setStand({ nr: i + 1, gesamt: fotos.length });
      try {
        await hochladen.mutateAsync({ id, datei: await alsJpeg(foto) });
      } catch (e) {
        fehler.push(fehlerText(e));
      }
    }
    laeuft.current = false;
    setStand(null);
    return fehler;
  }
  return { alle, stand };
}
