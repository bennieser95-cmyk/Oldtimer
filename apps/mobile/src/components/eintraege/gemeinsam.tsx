import { use, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Check, Pencil, Trash2 } from "lucide-react-native";
import type { Fahrzeug } from "@oldtimer/shared";
import { geaendert } from "@oldtimer/shared/formular";
import { useFahrzeuge } from "@oldtimer/shared/hooks";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Formularseite } from "@/components/bildschirm";
import { Bestaetigung } from "@/components/ui/blatt";
import { Auswahlfeld } from "@/components/ui/feld";
import { useGross } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Fehlerzustand, Leerzustand, Skeleton } from "@/components/ui/zustand";
import { Formularstand } from "@/lib/formularstand";
import { useGrenze } from "@/lib/grenze";
import { TIPP } from "@/lib/masse";
import { useFarben } from "@/lib/thema";

export function useSchliessen() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace("/"));
}

/**
 * Beim Ändern nur senden, was in diesem Formular anders wurde. Verglichen wird mit dem Stand beim Öffnen.
 */
export function useAenderungen<T extends object>(werte: T) {
  const [start] = useState(werte);
  return () => {
    const neu = geaendert(werte, start);
    return Object.keys(neu).length ? neu : null;
  };
}

export const fahrzeugName = (f: Pick<Fahrzeug, "marke" | "modell">) => `${f.marke} ${f.modell}`;

type Abfrage<T> = { data: T | undefined; isPending: boolean; error: unknown; refetch: () => unknown };

/**
 * Formular erst zeigen, wenn die Vorgaben da sind: `useState` übernimmt sie nur einmal.
 * `finde` liefert den Eintrag aus den geladenen Daten; er wird gemerkt, damit die Seite beim Löschen nicht umspringt.
 */
export function Vorgabe<D, T>({ titel, abfrage, finde, children }: { titel: string; abfrage: Abfrage<D>; finde: (daten: D) => T | undefined; children: (wert: T) => ReactNode }) {
  const [gemerkt, setGemerkt] = useState<T>();
  const gefunden = abfrage.data === undefined ? undefined : finde(abfrage.data);
  if (gemerkt === undefined && gefunden !== undefined) setGemerkt(() => gefunden);
  const wert = gemerkt ?? gefunden;
  const schliessen = useSchliessen();
  if (wert !== undefined) return children(wert);
  return (
    <Formularseite titel={titel} knopf={abfrage.isPending ? "Speichern" : "Schließen"} formular={{ senden: async () => { if (!abfrage.isPending) schliessen(); }, laedt: abfrage.isPending, meldung: null }}>
      {abfrage.isPending ? (
        <><Skeleton style={s.feld} /><Skeleton style={s.feld} /><Skeleton style={s.feld} /></>
      ) : abfrage.data === undefined ? (
        <Fehlerzustand fehler={abfrage.error} erneut={abfrage.refetch} />
      ) : (
        <Leerzustand symbol={Trash2} titel="Nicht gefunden" text="Diesen Eintrag gibt es nicht mehr." />
      )}
    </Formularseite>
  );
}

/** Fahrzeug eines neuen Eintrags: aus der Adresse, sonst zum Auswählen (bei nur einem schon gewählt). */
export function useFahrzeugWahl(vorgabe: string | undefined, fehler: string | undefined, wahl?: [string | null, (id: string | null) => void]) {
  const q = useFahrzeuge(), { gesperrt } = useGrenze();
  const eigene = useState<string | null>(null);
  const [gewaehlt, setGewaehlt] = wahl ?? eigene;
  // Gesperrte Fahrzeuge werden für Neues nicht angeboten.
  const frei = (q.data ?? []).filter((f) => !gesperrt.has(f.id));
  const id = vorgabe ?? (gewaehlt && !gesperrt.has(gewaehlt) ? gewaehlt : frei.length === 1 ? frei[0]!.id : null);
  const feld = vorgabe ? null : q.isError && !q.data ? (
    // Ohne die Liste gäbe es nichts zu wählen.
    <Fehlerzustand fehler={q.error} erneut={q.refetch} />
  ) : (
    <Auswahlfeld label="Fahrzeug" wert={id} onWert={setGewaehlt} fehler={fehler && "Bitte ein Fahrzeug wählen"}
      hilfe={q.data && !q.data.length ? "Lege zuerst in der Garage ein Fahrzeug an." : undefined}
      optionen={Object.fromEntries(frei.map((f) => [f.id, fahrzeugName(f)]))} />
  );
  return [id ?? "", feld] as const;
}

/** Knopf unten im Formular, mit Rückfrage. */
export function Loeschen({ was, titel, aktion }: { was: string; titel: string; aktion: () => Promise<unknown> }) {
  const [offen, setOffen] = useState(false);
  const schliessen = useSchliessen();
  const { freigeben } = use(Formularstand);
  return (
    <>
      <Knopf art="neben" symbol={Trash2} onPress={() => setOffen(true)}>{`${was} löschen`}</Knopf>
      <Bestaetigung offen={offen} onSchliessen={() => setOffen(false)} titel={`${was} löschen?`} text={`„${titel}“ wird endgültig gelöscht.`}
        aktion={async () => { await aktion(); freigeben(); hinweis("Gelöscht"); schliessen(); }} />
    </>
  );
}

export const StiftKnopf = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Knopf art="neben" symbol={Pencil} nurSymbol onPress={onPress}>{label}</Knopf>
);

/** Runder Haken zum Abhaken. */
export function Haken({ an, laedt, label, onPress }: { an: boolean; laedt?: boolean; label: string; onPress: () => void }) {
  const f = useFarben();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked: an, busy: !!laedt }} aria-checked={an} disabled={laedt} onPress={onPress} style={({ pressed }) => [s.haken, pressed && s.gedrueckt]}>
      <View style={[s.kreis, { borderColor: an ? f.text : f.text2, backgroundColor: an ? f.text : "transparent" }]}>
        {laedt ? <ActivityIndicator size="small" color={an ? f.hintergrund : f.text} /> : an && <Check size={16} strokeWidth={3} color={f.hintergrund} />}
      </View>
    </Pressable>
  );
}

/** Zeile in einer Karte: links Symbol oder Haken, Mitte antippbar, rechts ein Wert. */
export function Zeile({ links, rechts, aktion, erste, onPress, label, children }: { links?: ReactNode; rechts?: ReactNode; /** Eigener Knopf rechts, neben der antippbaren Fläche. */ aktion?: ReactNode; erste?: boolean; onPress?: () => void; label?: string; children: ReactNode }) {
  const f = useFarben(), gross = useGross(), { fontScale } = useWindowDimensions();
  return (
    <View style={[s.zeile, !erste && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: f.linie }]}>
      {links}
      <Pressable accessibilityRole={onPress ? "button" : undefined} accessibilityHint={label} disabled={!onPress} onPress={onPress} style={({ pressed }) => [s.mitte, gross && s.mitteGross, pressed && s.gedrueckt]}>
        {/* Bei großer Schrift rutscht der Wert rechts unter den Text, wenn daneben kein Platz ist. */}
        <View style={[s.text, gross && { flexGrow: 1, flexShrink: 1, flexBasis: 130 * fontScale }]}>{children}</View>
        {rechts}
      </Pressable>
      {aktion}
    </View>
  );
}

const s = StyleSheet.create({
  feld: { height: 52, borderRadius: 16 },
  haken: { width: TIPP, height: TIPP, marginLeft: -9, alignItems: "center", justifyContent: "center" },
  kreis: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  gedrueckt: { opacity: 0.6 },
  zeile: { flexDirection: "row", alignItems: "center", gap: 6 },
  mitte: { flex: 1, minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  mitteGross: { flexWrap: "wrap", alignContent: "center", justifyContent: "flex-end", rowGap: 4 },
  text: { flex: 1, gap: 2 },
});
