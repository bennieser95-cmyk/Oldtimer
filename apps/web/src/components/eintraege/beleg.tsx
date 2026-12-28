"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CircleAlert, ImagePlus, LoaderCircle, RotateCw, ScanText } from "lucide-react";
import { BELEG_MIMES, MAX_BILD_BYTES, type Beleg, type Fahrzeug } from "@oldtimer/shared";
import { useBelegLesen, useDokumentNeu } from "@oldtimer/shared/hooks";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { useSperre } from "@/components/stufe";
import { Segment } from "@/components/ui/auswahl";
import { Dialog } from "@/components/ui/dialog";
import { Knopf } from "@/components/ui/knopf";
import { AmComputer } from "./handy";
import { KostenFormular } from "./kosten";
import type { BelegModus, Kopf } from "./kopf";
import { TankungFormular } from "./tankung";

const LEER: Beleg = { datum: null, betragCent: null, art: null, liter: null };

/** Handy und Tablet: grober Zeiger, also mit Kamera in der Hand. */
const amHandy = () => matchMedia("(pointer: coarse)").matches;

/**
 * „Beleg scannen“: Bild wählen, lesen lassen, prüfen, speichern. Gespeichert wird erst beim Bestätigen.
 * Am Computer erklärt der Dialog zuerst den Weg über das Handy. `sofort` öffnet ihn gleich (`?beleg=1`).
 */
export function BelegKnopf({ autos, fahrzeugId, sofort }: { autos: Fahrzeug[]; fahrzeugId?: string; sofort?: boolean }) {
  const eingabe = useRef<HTMLInputElement>(null);
  const [datei, setDatei] = useState<File | null>(null);
  const [offen, setOffen] = useState(!!sofort);
  const [falsch, setFalsch] = useState<string | null>(null);
  const [selbst, setSelbst] = useState(false);
  const lesen = useBelegLesen();
  const sperre = useSperre();
  const waehlen = () => eingabe.current?.click();

  function gewaehlt(neu: File) {
    const fehler = !(BELEG_MIMES as readonly string[]).includes(neu.type) ? "Dieser Dateityp geht nicht. Erlaubt sind Fotos als JPEG, PNG oder WebP."
      : neu.size > MAX_BILD_BYTES ? `Das Bild ist zu groß. Höchstens ${MAX_BILD_BYTES / 1024 / 1024} MB.`
      : null;
    setDatei(neu);
    setFalsch(fehler);
    setSelbst(false);
    setOffen(true);
    lesen.reset();
    if (!fehler) lesen.mutate(neu);
  }

  function schliessen() {
    setOffen(false);
    setDatei(null);
    setFalsch(null);
    lesen.reset(); // Eine noch laufende Antwort wird verworfen.
    // Neu laden soll die Ansicht nicht wieder öffnen.
    const adresse = new URL(location.href);
    adresse.searchParams.delete("beleg");
    if (adresse.href !== location.href) history.replaceState(null, "", adresse);
  }

  function start() {
    if (amHandy()) return waehlen();
    setOffen(true);
  }

  const werte = lesen.data ?? (selbst ? LEER : undefined);

  return (
    <>
      <Knopf art="neben" symbol={ScanText} onClick={() => sperre.neu(fahrzeugId, start)}>Beleg scannen</Knopf>
      <input ref={eingabe} type="file" accept={BELEG_MIMES.join(",")} hidden onChange={(e) => { const neu = e.target.files?.[0]; if (neu) gewaehlt(neu); e.target.value = ""; }} />
      {sperre.dialog}
      <Dialog offen={offen} onSchliessen={schliessen} titel={datei || (offen && amHandy()) ? "Beleg scannen" : "Beleg mit dem Handy scannen"} breit={!!werte}>
        {!datei ? (
          amHandy()
            ? <Knopf autoFocus symbol={Camera} className="min-h-24 w-full !text-base" onClick={waehlen}>Beleg fotografieren</Knopf>
            : <AmComputer fahrzeugId={fahrzeugId} onDatei={waehlen} onFertig={schliessen} />
        ) : falsch ? (
          <>
            <p role="alert" className="text-faellig">{falsch}</p>
            <div className="mt-6 flex justify-end"><Knopf symbol={ImagePlus} onClick={waehlen}>Anderes Bild wählen</Knopf></div>
          </>
        ) : werte ? (
          <Pruefen datei={datei} werte={werte} autos={autos.filter((a) => !sperre.gesperrt.has(a.id))} fahrzeugId={fahrzeugId} onFertig={schliessen} />
        ) : lesen.isError ? (
          <>
            <p role="alert" className="text-faellig">{fehlerText(lesen.error)}</p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Knopf art="still" onClick={() => setSelbst(true)}>Selbst eintragen</Knopf>
              <Knopf art="neben" symbol={ImagePlus} onClick={waehlen}>Anderes Bild wählen</Knopf>
              <Knopf symbol={RotateCw} onClick={() => datei && lesen.mutate(datei)}>Noch einmal versuchen</Knopf>
            </div>
          </>
        ) : (
          <>
            <p role="status" className="flex items-center gap-3 py-4">
              <LoaderCircle className="size-6 shrink-0 animate-spin" aria-hidden="true" />
              Der Beleg wird gelesen. Das dauert ein paar Sekunden.
            </p>
            <div className="mt-4 flex justify-end"><Knopf art="neben" onClick={schliessen}>Abbrechen</Knopf></div>
          </>
        )}
      </Dialog>
    </>
  );
}

function Vorschau({ datei }: { datei: File }) {
  const [adresse, setAdresse] = useState<string>();
  useEffect(() => {
    const neu = URL.createObjectURL(datei);
    setAdresse(neu);
    return () => URL.revokeObjectURL(neu);
  }, [datei]);
  return (
    // Lange Kassenzettel lassen sich im Rahmen verschieben, auch mit den Pfeiltasten.
    <div tabIndex={0} role="region" aria-label="Vorschau des Belegs" className="max-h-56 overflow-auto rounded-feld bg-flaeche2 sm:sticky sm:top-0 sm:max-h-[60dvh]">
      {adresse && <img src={adresse} alt="Dein Beleg" className="w-full" />}
    </div>
  );
}

function Pruefen({ datei, werte, autos, fahrzeugId, onFertig }: { datei: File; werte: Beleg; autos: Fahrzeug[]; fahrzeugId?: string; onFertig: () => void }) {
  const [art, setArt] = useState<"tankung" | "kosten">(werte.art === "tankung" ? "tankung" : "kosten");
  const kopf = useState<Kopf>(() => ({
    // Ein gesperrtes Fahrzeug aus der Adresse steht nicht in `autos` und wird nicht vorgewählt.
    auto: autos.find((a) => a.id === fahrzeugId)?.id ?? (autos.length === 1 ? autos[0]!.id : null),
    datum: werte.datum,
    euro: werte.betragCent == null ? null : werte.betragCent / 100,
  }));
  /** Gesetzt, sobald der Eintrag gespeichert ist. Dann gibt es das Formular nicht mehr, also auch keinen zweiten Eintrag. */
  const [ablage, setAblage] = useState<{ fahrzeugId: string; titel: string } | null>(null);
  const dokument = useDokumentNeu();

  function ablegen(wohin: { fahrzeugId: string; titel: string }) {
    setAblage(wohin);
    dokument.mutateAsync({ ...wohin, art: "rechnung", datei }).then(() => { hinweis("Gespeichert, mit Beleg"); onFertig(); }, () => {});
  }

  if (ablage)
    return dokument.isError ? (
      <>
        <p role="alert" className="flex gap-3">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-faellig" aria-hidden="true" />
          <span><span className="block font-semibold">Der Eintrag ist gespeichert. Das Bild noch nicht.</span>{fehlerText(dokument.error)}</span>
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Knopf art="neben" onClick={onFertig}>Ohne Bild schließen</Knopf>
          <Knopf symbol={RotateCw} onClick={() => ablegen(ablage)}>Beleg erneut ablegen</Knopf>
        </div>
      </>
    ) : (
      <p role="status" className="flex items-center gap-3 py-4"><LoaderCircle className="size-6 shrink-0 animate-spin" aria-hidden="true" />Der Beleg wird abgelegt.</p>
    );

  const modus: BelegModus = { werte, kopf, autos, gespeichert: (id, titel) => ablegen({ fahrzeugId: id, titel }) };
  const nichts = Object.values(werte).every((w) => w === null);
  const auto = autos.find((a) => a.id === kopf[0].auto);
  return (
    <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-start sm:gap-6">
      <Vorschau datei={datei} />
      <div className="min-w-0">
        <p role="status" className="mb-4 flex gap-2.5 rounded-feld bg-flaeche2 px-4 py-3">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-bald" aria-hidden="true" />
          <span><span className="font-semibold">Bitte prüfen.</span> {nichts ? "Auf dem Bild war nichts sicher lesbar. Trag die Werte selbst ein." : "Vergleiche die Werte mit dem Beleg."}</span>
        </p>
        <Segment label="Speichern als" optionen={{ tankung: "Tankung", kosten: "Kosten" }} wert={art} onWert={setArt} className="mb-4" />
        {/* Beide bleiben bestehen, damit Eingaben beim Umschalten nicht verschwinden. */}
        <div hidden={art !== "tankung"}><TankungFormular fahrzeug={auto} beleg={modus} onFertig={onFertig} /></div>
        <div hidden={art !== "kosten"}><KostenFormular autos={autos} beleg={modus} onFertig={onFertig} /></div>
      </div>
    </div>
  );
}
