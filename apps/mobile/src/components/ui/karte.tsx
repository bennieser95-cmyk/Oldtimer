import { createContext, use, type ReactNode } from "react";
import { StyleSheet, View, useWindowDimensions, type ViewProps } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { RADIUS } from "@oldtimer/shared";
import { TIPP } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import { Txt } from "./txt";

/** Wahr auf Karten und Blättern. Felder und Nebenknöpfe sind dort grau, auf der Seite weiß. */
export const AufKarte = createContext(false);
export function useEinsatz() {
  const f = useFarben();
  return use(AufKarte) ? f.flaeche2 : f.flaeche;
}

/** Große Schrift am Gerät: Nebeneinander darf dann umbrechen, nichts wird gekürzt. */
export const useGross = () => useWindowDimensions().fontScale > 1.15;

/** Weiße runde Fläche. Karten nie ineinander legen. */
export function Karte({ style, children, ...rest }: ViewProps) {
  const f = useFarben();
  return (
    <AufKarte value>
      <View style={[s.karte, { backgroundColor: f.flaeche }, style]} {...rest}>{children}</View>
    </AufKarte>
  );
}

/** Symbol im Kreis, wie in Konzept.jpg. */
export function Kreis({ symbol: S, gruen, gross }: { symbol: LucideIcon; gruen?: boolean; gross?: boolean }) {
  const f = useFarben();
  const d = gross ? 56 : TIPP;
  return (
    <View style={[s.mitte, { width: d, height: d, borderRadius: d / 2, backgroundColor: gruen ? f.akzent : f.flaeche2 }]}>
      <S size={gross ? 24 : 20} color={gruen ? f.aufAkzent : f.text} />
    </View>
  );
}

/** Überschrift eines Abschnitts mit Symbol links und Aktion rechts. */
export function Abschnittstitel({ symbol: S, aktion, children }: { symbol?: LucideIcon; aktion?: ReactNode; children: string }) {
  const f = useFarben(), gross = useGross();
  return (
    <View style={[s.titel, gross && s.umbrechen]}>
      <View style={s.titelText}>
        {S && <S size={20} color={f.text} />}
        <Txt art="abschnitt" ueberschrift numberOfLines={gross ? undefined : 1} style={s.schrumpft}>{children}</Txt>
      </View>
      {aktion}
    </View>
  );
}

/** Kachel mit Symbol im Kreis, großem Wert und kleiner Bezeichnung. */
export function Wertkarte({ symbol, wert, einheit, titel, style }: { symbol: LucideIcon; wert: string; einheit?: string; titel: string; style?: ViewProps["style"] }) {
  return (
    <Karte style={[s.wert, style]} accessible accessibilityLabel={`${titel}: ${wert} ${einheit ?? ""}`}>
      <Kreis symbol={symbol} />
      <View>
        <View style={s.wertZeile}>
          <Txt art="zahl">{wert}</Txt>
          {einheit && <Txt art="mini" farbe="text2">{einheit}</Txt>}
        </View>
        <Txt art="klein" farbe="text2">{titel}</Txt>
      </View>
    </Karte>
  );
}

/** Zeilen wie im Datenblatt. Leere Werte erscheinen als „Keine Angabe“. */
export function Datenliste({ zeilen }: { zeilen: [name: string, wert: string | number | null | undefined][] }) {
  const f = useFarben(), gross = useGross();
  return (
    <View>
      {zeilen.map(([name, wert], i) => {
        const leer = wert == null || wert === "";
        return (
          <View key={name} accessible style={[s.zeile, gross && s.zeileGross, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: f.linie }]}>
            <Txt farbe="text2" style={s.schrumpft}>{name}</Txt>
            <Txt art={leer ? "text" : "stark"} farbe={leer ? "text2" : "text"} style={[s.zeileWert, gross && s.zeileWertGross]}>{leer ? "Keine Angabe" : wert}</Txt>
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  karte: { borderRadius: RADIUS.karte, borderCurve: "continuous", padding: 20 },
  mitte: { alignItems: "center", justifyContent: "center" },
  titel: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: TIPP, marginBottom: 12 },
  titelText: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  schrumpft: { flexShrink: 1 },
  wert: { flex: 1, justifyContent: "space-between", gap: 24, padding: 14 },
  wertZeile: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 4 },
  zeile: { flexDirection: "row", justifyContent: "space-between", gap: 24, paddingVertical: 10 },
  zeileWert: { flex: 1, textAlign: "right" },
  umbrechen: { flexWrap: "wrap" },
  zeileGross: { flexWrap: "wrap", columnGap: 16, rowGap: 2 },
  // Passt der Wert nicht neben die Bezeichnung, bekommt er darunter die ganze Zeile.
  zeileWertGross: { flexGrow: 1, flexShrink: 1, flexBasis: "auto" },
});
