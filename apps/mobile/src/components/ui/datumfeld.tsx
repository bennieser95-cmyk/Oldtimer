import { use, useState } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { CalendarDays, Clock } from "lucide-react-native";
import { datumText, heuteIso } from "@oldtimer/shared";
import { Formularstand } from "@/lib/formularstand";
import { useDunkel, useFarben } from "@/lib/thema";
import { Blatt } from "./blatt";
import { Waehlfeld } from "./feld";
import { Knopf } from "./knopf";

export type DatumfeldProps = {
  label: string; fehler?: string; hilfe?: string; style?: StyleProp<ViewStyle>;
  /** „JJJJ-MM-TT“, bei art="zeit" „HH:MM“, oder null. */
  wert: string | null | undefined;
  onWert: (wert: string | null) => void;
  art?: "datum" | "zeit";
};

const zwei = (n: number) => String(n).padStart(2, "0");

/** Auswahl des Systems: Kalender auf Android, Drehrad auf dem iPhone. Im Browser siehe datumfeld.web.tsx. */
export function Datumfeld({ wert, onWert: melde, art = "datum", ...rest }: DatumfeldProps) {
  const { benutzt } = use(Formularstand);
  const onWert = (neu: string | null) => { if (neu !== (wert ?? null)) benutzt(); melde(neu); };
  const zeit = art === "zeit";
  const dunkel = useDunkel(), f = useFarben();
  const [entwurf, setEntwurf] = useState<Date | null>(null);
  const alsDate = () => (zeit ? new Date(`${heuteIso()}T${wert ?? "09:00"}:00`) : new Date(`${wert ?? heuteIso()}T12:00:00`));
  const melden = (d: Date) => onWert(zeit ? `${zwei(d.getHours())}:${zwei(d.getMinutes())}` : heuteIso(d));
  const schliessen = () => setEntwurf(null);

  function oeffnen() {
    if (Platform.OS !== "android") return setEntwurf(alsDate());
    DateTimePickerAndroid.open({
      value: alsDate(), mode: zeit ? "time" : "date", is24Hour: true, firstDayOfWeek: 1,
      positiveButton: { label: "Übernehmen" }, negativeButton: { label: "Abbrechen" }, neutralButton: { label: "Leeren" },
      onValueChange: (_, d) => melden(d), onNeutralButtonPress: () => onWert(null),
    });
  }

  return (
    <>
      <Waehlfeld {...rest} text={wert ? (zeit ? `${wert} Uhr` : datumText(wert)) : null} platzhalter="Keine Angabe" symbol={zeit ? Clock : CalendarDays} onPress={oeffnen} />
      <Blatt offen={!!entwurf} onSchliessen={schliessen} titel={rest.label}>
        {entwurf && <DateTimePicker value={entwurf} mode={zeit ? "time" : "date"} display="spinner" locale="de-DE" themeVariant={dunkel ? "dark" : "light"} textColor={f.text} onValueChange={(_, d) => setEntwurf(d)} />}
        <View style={s.knoepfe}>
          <Knopf art="neben" style={s.knopf} onPress={() => { onWert(null); schliessen(); }}>Leeren</Knopf>
          <Knopf style={s.knopf} onPress={() => { if (entwurf) melden(entwurf); schliessen(); }}>Übernehmen</Knopf>
        </View>
      </Blatt>
    </>
  );
}

const s = StyleSheet.create({ knoepfe: { flexDirection: "row", gap: 8, marginTop: 8 }, knopf: { flex: 1, minHeight: 52 } });
