import { use, useState, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Switch, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from "react-native";
import { Check, ChevronDown, Eye, EyeOff, type LucideIcon } from "lucide-react-native";
import { RADIUS, zahlLesen } from "@oldtimer/shared";
import { Formularstand } from "@/lib/formularstand";
import { SCHRIFT, TIPP } from "@/lib/masse";
import { useFarben } from "@/lib/thema";
import { Blatt } from "./blatt";
import { useEinsatz, useGross } from "./karte";
import { Txt } from "./txt";

type RahmenProps = { label: string; fehler?: string; hilfe?: string; style?: StyleProp<ViewStyle> };

/** Beschriftung, Feld und darunter Fehler oder Hilfe. */
export function Rahmen({ label, fehler, hilfe, style, children }: RahmenProps & { children: ReactNode }) {
  const text = fehler ?? hilfe;
  return (
    <View style={style}>
      <Txt art="klein" style={s.label}>{label}</Txt>
      {children}
      {text && <Txt art="klein" farbe={fehler ? "faellig" : "text2"} accessibilityLiveRegion={fehler ? "polite" : undefined} style={s.unter}>{text}</Txt>}
    </View>
  );
}

export function useFeldStil(fehler: string | undefined, aktiv = false): StyleProp<ViewStyle> {
  const f = useFarben(), einsatz = useEinsatz();
  return [s.feld, { backgroundColor: einsatz, borderColor: fehler ? f.faellig : aktiv ? f.text : "transparent" }];
}

type TextfeldProps = RahmenProps & Omit<TextInputProps, "value" | "onChangeText" | "style"> & {
  wert: string;
  onWert: (wert: string) => void;
  symbol?: LucideIcon;
  /** Kurzer Zusatz rechts im Feld, z. B. „km“. */
  einheit?: string;
  passwort?: boolean;
  mehrzeilig?: boolean;
};

export function Textfeld({ label, fehler, hilfe, style, wert, onWert, symbol: S, einheit, passwort, mehrzeilig, onFocus, onBlur, ...rest }: TextfeldProps) {
  const f = useFarben();
  const [aktiv, setAktiv] = useState(false), [sichtbar, setSichtbar] = useState(false);
  const { benutzt } = use(Formularstand);
  const stil = useFeldStil(fehler, aktiv);
  return (
    <Rahmen {...{ label, fehler, hilfe, style }}>
      <View style={[stil, mehrzeilig && s.hoch]}>
        {S && <S size={20} color={f.text2} />}
        <TextInput
          value={wert} onChangeText={(t) => { benutzt(); onWert(t); }} multiline={mehrzeilig} secureTextEntry={passwort && !sichtbar}
          accessibilityLabel={label} accessibilityHint={fehler ?? hilfe} aria-invalid={!!fehler}
          placeholderTextColor={f.text2} selectionColor={f.text} maxFontSizeMultiplier={1.6}
          {...(passwort && { autoCapitalize: "none", autoCorrect: false })}
          onFocus={(e) => { setAktiv(true); onFocus?.(e); }} onBlur={(e) => { setAktiv(false); onBlur?.(e); }}
          style={[s.eingabe, { color: f.text }, mehrzeilig && s.mehrzeilig, Platform.OS === "web" && WEB_OHNE_RAND]}
          {...rest}
        />
        {einheit && <Txt art="klein" farbe="text2">{einheit}</Txt>}
        {passwort && (
          <Pressable accessibilityRole="switch" accessibilityLabel="Passwort anzeigen" accessibilityState={{ checked: sichtbar }} onPress={() => setSichtbar(!sichtbar)} style={s.auge}>
            {sichtbar ? <EyeOff size={20} color={f.text2} /> : <Eye size={20} color={f.text2} />}
          </Pressable>
        )}
      </View>
    </Rahmen>
  );
}

/** Beträge mit zwei Stellen: 95,4 € wird „95,40“. */
const alsText = (n: number | null | undefined, einheit?: string) =>
  n == null || Number.isNaN(n) ? "" : String(n).replace(".", ",").replace(/,\d$/, einheit === "€" ? "$&0" : "$&");

/** Leer meldet null, Unlesbares NaN. So antwortet die Prüfung, statt die Eingabe still zu verwerfen. */
export function Zahlfeld({ wert, onWert, ...rest }: Omit<TextfeldProps, "wert" | "onWert" | "passwort" | "mehrzeilig"> & { wert: number | null | undefined; onWert: (wert: number | null) => void }) {
  const lesen = (t: string) => (t.trim() ? (zahlLesen(t) ?? NaN) : null);
  const [text, setText] = useState(alsText(wert, rest.einheit));
  // Nur übernehmen, wenn der Wert von außen kommt. Sonst würde „2,“ beim Tippen zu „2“.
  if (!Object.is(lesen(text), wert ?? null)) setText(alsText(wert, rest.einheit));
  return <Textfeld keyboardType="decimal-pad" {...rest} wert={text} onWert={(t) => { setText(t); onWert(lesen(t)); }} />;
}

/** Sieht aus wie ein Feld, öffnet aber eine Auswahl. */
export function Waehlfeld({ label, fehler, hilfe, style, text, platzhalter, symbol: S, onPress }: RahmenProps & { text: string | null; platzhalter: string; symbol: LucideIcon; onPress: () => void }) {
  const f = useFarben(), gross = useGross();
  const stil = useFeldStil(fehler);
  return (
    <Rahmen {...{ label, fehler, hilfe, style }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${text ?? platzhalter}`} accessibilityHint={fehler ?? "Öffnet die Auswahl"} onPress={onPress} style={({ pressed }) => [stil, gross && s.luft, pressed && s.gedrueckt]}>
        {/* Bei großer Schrift bricht die Auswahl um, statt gekürzt zu werden. */}
        <Txt farbe={text ? "text" : "text2"} numberOfLines={gross ? undefined : 1} style={s.fuellt}>{text ?? platzhalter}</Txt>
        <S size={20} color={f.text2} />
      </Pressable>
    </Rahmen>
  );
}

/** `optionen` ist direkt ein Objekt aus TEXTE, z. B. TEXTE.getriebe. Mit `leer` ist „nichts gewählt“ erlaubt. */
export function Auswahlfeld<W extends string>({ wert, onWert, optionen, leer, ...rest }: RahmenProps & {
  wert: W | null | undefined;
  onWert: (wert: W | null) => void;
  optionen: Readonly<Record<W, string>>;
  leer?: string;
}) {
  const f = useFarben();
  const [offen, setOffen] = useState(false);
  const { benutzt } = use(Formularstand);
  const zeilen: [W | null, string][] = [...(leer != null ? [[null, leer] as [null, string]] : []), ...(Object.entries(optionen) as [W, string][])];
  return (
    <>
      <Waehlfeld {...rest} text={wert ? optionen[wert] : null} platzhalter={leer ?? "Bitte wählen"} symbol={ChevronDown} onPress={() => setOffen(true)} />
      <Blatt offen={offen} onSchliessen={() => setOffen(false)} titel={rest.label}>
        {zeilen.map(([w, t], i) => {
          const an = w === (wert ?? null);
          return (
            <Pressable key={t} accessibilityRole="radio" accessibilityState={{ checked: an }} onPress={() => { if (!an) { benutzt(); onWert(w); } setOffen(false); }} style={({ pressed }) => [s.option, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: f.linie }, pressed && s.gedrueckt]}>
              <Txt art={an ? "stark" : "text"} style={s.fuellt}>{t}</Txt>
              {an && <Check size={20} color={f.text} />}
            </Pressable>
          );
        })}
      </Blatt>
    </>
  );
}

/** Ja oder Nein, z. B. „Vollgetankt“. */
export function Schalter({ label, hilfe, wert, onWert }: { label: string; hilfe?: string; wert: boolean; onWert: (wert: boolean) => void }) {
  const f = useFarben();
  const { benutzt } = use(Formularstand);
  return (
    <View style={s.schalter}>
      <View style={s.fuellt}>
        <Txt art="stark">{label}</Txt>
        {hilfe && <Txt art="klein" farbe="text2">{hilfe}</Txt>}
      </View>
      <Switch accessibilityLabel={label} value={wert} onValueChange={(an) => { benutzt(); onWert(an); }} trackColor={{ true: f.akzentKraeftig, false: f.text2 }} thumbColor={f.aufLeiste} {...(Platform.OS === "web" && { activeThumbColor: f.aufLeiste })} />
    </View>
  );
}

// Der Rahmen des Feldes zeigt den Fokus schon.
const WEB_OHNE_RAND = { outlineStyle: "none" } as object;

const s = StyleSheet.create({
  label: { marginBottom: 6 },
  unter: { marginTop: 6 },
  feld: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, borderRadius: RADIUS.feld, borderCurve: "continuous", borderWidth: 2 },
  hoch: { alignItems: "flex-start" },
  luft: { paddingVertical: 8 },
  eingabe: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 0, fontSize: 16, fontFamily: SCHRIFT[400] },
  mehrzeilig: { minHeight: 112, paddingVertical: 12, lineHeight: 22, textAlignVertical: "top" },
  auge: { width: TIPP, height: TIPP, marginRight: -12, alignItems: "center", justifyContent: "center" },
  fuellt: { flex: 1 },
  gedrueckt: { opacity: 0.6 },
  option: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12 },
  schalter: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 16 },
});
