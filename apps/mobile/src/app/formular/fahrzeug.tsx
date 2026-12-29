import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Camera, ImagePlus, X } from "lucide-react-native";
import { ApiFehler, KRAFTSTOFFE, MONATE, RADIUS, TEXTE, ZUSTAENDE, type Fahrzeug, type FahrzeugEingabe } from "@oldtimer/shared";
import { geaendert, useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { useFahrzeug, useFahrzeugAendern, useFahrzeugNeu } from "@oldtimer/shared/hooks";
import { Bildschirm, Formularseite, Kopf } from "@/components/bildschirm";
import { useHochladen } from "@/components/fahrzeug/hochladen";
import { Datumfeld } from "@/components/ui/datumfeld";
import { Auswahlfeld, Textfeld, Zahlfeld } from "@/components/ui/feld";
import { Abschnittstitel } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { Txt } from "@/components/ui/txt";
import { Fehlerzustand, Skeleton } from "@/components/ui/zustand";
import { ausGalerie, ausKamera, type Foto } from "@/lib/bildauswahl";

export default function FahrzeugFormular() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return id ? <Bearbeiten id={id} /> : <Eingaben />;
}

function Bearbeiten({ id }: { id: string }) {
  const q = useFahrzeug(id);
  // Erst mit den geladenen Werten öffnen, sonst stünden leere Felder da.
  if (q.data) return <Eingaben fahrzeug={q.data} />;
  return (
    <Bildschirm kopf={<Kopf titel="Fahrzeug bearbeiten" zurueck />}>
      {q.isError ? <Fehlerzustand fehler={q.error} erneut={q.refetch} /> : <Skeleton style={s.laden} />}
    </Bildschirm>
  );
}

const TEXTFELDER = ["kennzeichen", "erstzulassung", "fin", "farbe", "notizen"] as const;
const monate = Object.fromEntries(MONATE.map((m, i) => [String(i + 1), m]));
// Wie im Web: ganzzahlige Schlüssel ("1" bis "5") rückte JavaScript sonst vor "1-" und "2+".
const zustaende = new Proxy(Object.fromEntries(ZUSTAENDE.map((z) => [z, z])) as Record<(typeof ZUSTAENDE)[number], string>, { ownKeys: () => [...ZUSTAENDE] });

function anfang(f?: Fahrzeug) {
  return {
    marke: f?.marke ?? "", modell: f?.modell ?? "", kmStand: f?.kmStand ?? null, kraftstoff: f?.kraftstoff ?? null,
    kennzeichen: f?.kennzeichen ?? "", saisonVon: f?.saisonVon ?? null, saisonBis: f?.saisonBis ?? null,
    baujahr: f?.baujahr ?? null, erstzulassung: f?.erstzulassung ?? null, fin: f?.fin ?? "", farbe: f?.farbe ?? "",
    zustand: f?.zustand ?? null, getriebe: f?.getriebe ?? null,
    leistungPs: f?.leistungPs ?? null, hubraumCcm: f?.hubraumCcm ?? null, zylinder: f?.zylinder ?? null,
    notizen: f?.notizen ?? "",
  };
}
type Werte = ReturnType<typeof anfang>;

/** Leere Textfelder werden gelöscht, nicht als "" gespeichert. */
function fuerServer(w: Werte): Record<string, unknown> {
  const e: Record<string, unknown> = { ...w };
  for (const k of TEXTFELDER) e[k] = w[k]?.trim() || null;
  return e;
}

function Eingaben({ fahrzeug }: { fahrzeug?: Fahrzeug }) {
  const router = useRouter();
  const [start] = useState(() => anfang(fahrzeug));
  const [w, setW] = useState(start);
  const [foto, setFoto] = useState<Foto | null>(null);
  const neu = useFahrzeugNeu(), aendern = useFahrzeugAendern();
  const { alle } = useHochladen();
  // Nach dem Anlegen darf erneutes Tippen kein zweites Fahrzeug erzeugen.
  const angelegt = useRef(false);
  const zu = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const formular = useFormular(async () => {
    if ((w.saisonVon == null) !== (w.saisonBis == null))
      throw new ApiFehler(400, "", { [w.saisonVon == null ? "saisonVon" : "saisonBis"]: "Bitte beide Monate wählen" });
    if (fahrzeug) {
      const neues = geaendert(fuerServer(w), fuerServer(start));
      if (Object.keys(neues).length) {
        await aendern.mutateAsync({ id: fahrzeug.id, ...neues } as Partial<FahrzeugEingabe> & { id: string });
        hinweis("Gespeichert");
      }
      return zu();
    }
    if (angelegt.current) return;
    const f = await neu.mutateAsync(fuerServer(w) as FahrzeugEingabe);
    angelegt.current = true;
    const schief = foto ? await alle(f.id, [foto]) : [];
    if (schief.length) hinweis(`Fahrzeug angelegt, aber das Foto nicht: ${schief[0]} Füg es unter „Bilder“ noch einmal hinzu.`, "fehler");
    else hinweis("Fahrzeug angelegt");
    router.replace({ pathname: "/fahrzeug/[id]", params: { id: f.id } });
  });

  const setzen = <K extends keyof Werte>(k: K) => (v: Werte[K]) => setW((alt) => ({ ...alt, [k]: v }));
  const monat = (k: "saisonVon" | "saisonBis") => ({
    wert: w[k] == null ? null : String(w[k]),
    onWert: (v: string | null) => setzen(k)(v == null ? null : Number(v)),
    optionen: monate, leer: "Keine Angabe", fehler: formular.felder[k],
  });
  const fehler = formular.felder;

  return (
    <Formularseite titel={fahrzeug ? "Bearbeiten" : "Neues Fahrzeug"} formular={formular} eingegeben={!!foto}>
      {!fahrzeug && (
        <View style={s.foto}>
          {foto && <Image source={{ uri: foto.uri }} contentFit="cover" accessible accessibilityLabel="Gewähltes Foto" style={s.vorschau} />}
          <View style={s.zeile}>
            <Knopf art="neben" symbol={ImagePlus} onPress={async () => { const [neues] = await ausGalerie(1); if (neues) setFoto(neues); }} style={s.halb}>{foto ? "Anderes Foto" : "Foto wählen"}</Knopf>
            {foto
              ? <Knopf art="neben" symbol={X} onPress={() => setFoto(null)} style={s.halb}>Entfernen</Knopf>
              : <Knopf art="neben" symbol={Camera} onPress={async () => { const [neues] = await ausKamera(); if (neues) setFoto(neues); }} style={s.halb}>Kamera</Knopf>}
          </View>
        </View>
      )}

      <Textfeld label="Marke" wert={w.marke} onWert={setzen("marke")} fehler={fehler.marke} placeholder="z. B. Porsche" />
      <Textfeld label="Modell" wert={w.modell} onWert={setzen("modell")} fehler={fehler.modell} placeholder="z. B. 911 Carrera 3.2" />
      <Zahlfeld label="Kilometerstand" einheit="km" wert={w.kmStand} onWert={setzen("kmStand")} fehler={fehler.kmStand} />
      <Auswahlfeld label="Kraftstoff" wert={w.kraftstoff} onWert={setzen("kraftstoff")} optionen={TEXTE.kraftstoff} fehler={fehler.kraftstoff && `Bitte wählen: ${KRAFTSTOFFE.map((k) => TEXTE.kraftstoff[k]).join(", ")}`} />

      <Gruppe titel="Kennzeichen und Saison">
        <Textfeld label="Kennzeichen" wert={w.kennzeichen} onWert={setzen("kennzeichen")} fehler={fehler.kennzeichen} autoCapitalize="characters" autoCorrect={false} />
        <Auswahlfeld label="Saison von" {...monat("saisonVon")} />
        <Auswahlfeld label="Saison bis" {...monat("saisonBis")} />
      </Gruppe>

      <Gruppe titel="Zum Fahrzeug">
        <Zahlfeld label="Baujahr" wert={w.baujahr} onWert={setzen("baujahr")} fehler={fehler.baujahr} />
        <Datumfeld label="Erstzulassung" wert={w.erstzulassung} onWert={setzen("erstzulassung")} fehler={fehler.erstzulassung} />
        <Textfeld label="Fahrgestellnummer (FIN)" wert={w.fin} onWert={setzen("fin")} fehler={fehler.fin} autoCapitalize="characters" autoCorrect={false} />
        <Textfeld label="Farbe" wert={w.farbe} onWert={setzen("farbe")} fehler={fehler.farbe} />
        <Auswahlfeld label="Zustandsnote" wert={w.zustand} onWert={setzen("zustand")} optionen={zustaende} leer="Keine Angabe" fehler={fehler.zustand} />
      </Gruppe>

      <Gruppe titel="Leistung und Getriebe">
        <Zahlfeld label="Leistung" einheit="PS" wert={w.leistungPs} onWert={setzen("leistungPs")} fehler={fehler.leistungPs} />
        <Zahlfeld label="Hubraum" einheit="cm³" wert={w.hubraumCcm} onWert={setzen("hubraumCcm")} fehler={fehler.hubraumCcm} />
        <Zahlfeld label="Zylinder" wert={w.zylinder} onWert={setzen("zylinder")} fehler={fehler.zylinder} />
        <Auswahlfeld label="Getriebe" wert={w.getriebe} onWert={setzen("getriebe")} optionen={TEXTE.getriebe} leer="Keine Angabe" fehler={fehler.getriebe} />
      </Gruppe>

      <Gruppe titel="Notizen">
        <Textfeld label="Notizen" wert={w.notizen} onWert={setzen("notizen")} fehler={fehler.notizen} mehrzeilig />
      </Gruppe>
    </Formularseite>
  );
}

function Gruppe({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <View style={s.gruppe}>
      <View>
        <Abschnittstitel>{titel}</Abschnittstitel>
        <Txt art="klein" farbe="text2" style={s.freiwillig}>Freiwillig</Txt>
      </View>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  laden: { height: 320 },
  foto: { gap: 12 },
  vorschau: { aspectRatio: 16 / 11, borderRadius: RADIUS.karte },
  zeile: { flexDirection: "row", gap: 8 },
  halb: { flex: 1, paddingHorizontal: 12 },
  gruppe: { gap: 16, marginTop: 12 },
  freiwillig: { marginTop: -12 },
});
