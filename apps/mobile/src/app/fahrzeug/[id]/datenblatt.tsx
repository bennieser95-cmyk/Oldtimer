import { useLocalSearchParams, useRouter } from "expo-router";
import { Pencil } from "lucide-react-native";
import { TEXTE, barText, datumText, kmText, kwAusPs, saisonText, zahlText, type Fahrzeug } from "@oldtimer/shared";
import { Bildschirm, Kopf, Spalten, useBreit } from "@/components/bildschirm";
import { MitFahrzeug } from "@/components/fahrzeug/seitenzustand";
import { Datenliste, Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";

/** Leere Werte bleiben null und erscheinen als „Keine Angabe“. */
const wenn = <T,>(wert: T | null, text: (w: T) => string) => (wert == null ? null : text(wert));

function zeilen(f: Fahrzeug): [string, string | number | null][] {
  return [
    ["Marke", f.marke], ["Modell", f.modell], ["km-Stand", kmText(f.kmStand)],
    ["Kennzeichen", f.kennzeichen], ["Saison", saisonText(f.saisonVon, f.saisonBis)],
    ["Baujahr", f.baujahr], ["Erstzulassung", wenn(f.erstzulassung, datumText)],
    ["FIN", f.fin], ["Farbe", f.farbe], ["Zustand", f.zustand],
    ["Getriebe", wenn(f.getriebe, (g) => TEXTE.getriebe[g])],
    ["Leistung (PS)", wenn(f.leistungPs, (ps) => `${zahlText(ps)} PS`)],
    ["Leistung (kW)", wenn(f.leistungPs, (ps) => `${zahlText(kwAusPs(ps))} kW`)],
    ["Kraftstoff", TEXTE.kraftstoff[f.kraftstoff]],
    ["Hubraum", wenn(f.hubraumCcm, (c) => `${zahlText(c)} cm³`)], ["Zylinder", f.zylinder],
    ["Tank", wenn(f.tankvolumenL, (l) => `${zahlText(l, l % 1 ? 1 : 0)} L`)],
    ["Tankstand", wenn(f.tankstandPct, (p) => `${p} %`)],
    ["Reifengröße", f.reifenGroesse],
    ["Reifendruck vorne (Soll)", wenn(f.druckSollVorne, barText)], ["Reifendruck hinten (Soll)", wenn(f.druckSollHinten, barText)],
    ["Reifendruck vorne (Ist)", wenn(f.druckIstVorne, barText)], ["Reifendruck hinten (Ist)", wenn(f.druckIstHinten, barText)],
    ["Druck gemessen am", wenn(f.druckGemessenAm, datumText)],
    ["Reifenbaujahr vorne", f.reifenBaujahrVorne], ["Reifenbaujahr hinten", f.reifenBaujahrHinten],
    ["Motorcode", f.motorcode], ["Motorbaujahr", f.motorBaujahr], ["Motorlaufleistung", wenn(f.motorKm, kmText)],
    ["Motor überholt am", wenn(f.motorUeberholtAm, datumText)],
    ["Ölsorte", f.oelSorte], ["Ölwechsel am", wenn(f.oelwechselAm, datumText)], ["Ölwechsel bei", wenn(f.oelwechselKm, kmText)],
    ["Ölintervall", wenn(f.oelIntervallKm, kmText)], ["Ölintervall (Zeit)", wenn(f.oelIntervallMonate, (m) => `${m} Monate`)],
    ["HU fällig am", wenn(f.huFaelligAm, datumText)],
  ];
}

export default function Datenblatt() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter(), breit = useBreit();
  return (
    <MitFahrzeug id={id} titel="Datenblatt">
      {(f, neuLaden) => {
        const alle = zeilen(f), halb = breit ? Math.ceil(alle.length / 2) : alle.length;
        return (
          <Bildschirm kopf={<Kopf titel="Datenblatt" zurueck aktionen={<Knopf art="neben" symbol={Pencil} nurSymbol onPress={() => router.push(`/formular/fahrzeug?id=${f.id}`)}>Datenblatt bearbeiten</Knopf>} />} neuLaden={neuLaden}>
            <Spalten
              links={<Karte><Datenliste zeilen={alle.slice(0, halb)} /></Karte>}
              rechts={
                <>
                  {breit && <Karte><Datenliste zeilen={alle.slice(halb)} /></Karte>}
                  {!!f.notizen && <Karte><Txt art="stark" ueberschrift>Notizen</Txt><Txt>{f.notizen}</Txt></Karte>}
                </>
              }
            />
          </Bildschirm>
        );
      }}
    </MitFahrzeug>
  );
}
