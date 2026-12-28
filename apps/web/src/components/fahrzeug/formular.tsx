"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ImagePlus, X } from "lucide-react";
import { ApiFehler, kwAusPs, MONATE, TEXTE, ZUSTAENDE, type Fahrzeug, type FahrzeugEingabe } from "@oldtimer/shared";
import { useFahrzeugAendern, useFahrzeugNeu } from "@oldtimer/shared/hooks";
import { geaendert, useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Dialog } from "@/components/ui/dialog";
import { Auswahlfeld, Datumfeld, Mehrzeilig, Textfeld, Zahlfeld } from "@/components/ui/feld";
import { Knopf } from "@/components/ui/knopf";
import { useHochladen } from "./bilder";

const MONATSWAHL: Record<string, string> = Object.fromEntries(MONATE.map((m, i) => [String(i + 1), m]));
const ZUSTANDSWAHL = Object.fromEntries(ZUSTAENDE.map((z) => [z, z])) as Record<(typeof ZUSTAENDE)[number], string>;
// Reihenfolge von Hand: Ziffernschlüssel wie „5“ würden sonst an den Anfang rutschen.
const ZUSTANDSLISTE = new Proxy(ZUSTANDSWAHL, { ownKeys: () => [...ZUSTAENDE] });

type Werte = {
  marke: string; modell: string; kennzeichen: string; farbe: string; fin: string; notizen: string;
  kmStand: number | null; baujahr: number | null; leistungPs: number | null; hubraumCcm: number | null; zylinder: number | null;
  saisonVon: number | null; saisonBis: number | null;
  erstzulassung: string | null;
  kraftstoff: Fahrzeug["kraftstoff"] | null; getriebe: Fahrzeug["getriebe"]; zustand: Fahrzeug["zustand"];
};
const TEXTFELDER = ["marke", "modell", "kennzeichen", "farbe", "fin", "notizen"] as const;

const startwerte = (f?: Fahrzeug): Werte => ({
  marke: f?.marke ?? "", modell: f?.modell ?? "", kennzeichen: f?.kennzeichen ?? "", farbe: f?.farbe ?? "", fin: f?.fin ?? "", notizen: f?.notizen ?? "",
  kmStand: f?.kmStand ?? null, baujahr: f?.baujahr ?? null, leistungPs: f?.leistungPs ?? null, hubraumCcm: f?.hubraumCcm ?? null, zylinder: f?.zylinder ?? null,
  saisonVon: f?.saisonVon ?? null, saisonBis: f?.saisonBis ?? null, erstzulassung: f?.erstzulassung ?? null,
  kraftstoff: f?.kraftstoff ?? null, getriebe: f?.getriebe ?? null, zustand: f?.zustand ?? null,
});

/** Leere Texte werden null, damit nirgends „“ gespeichert wird. */
function alsEingabe(w: Werte) {
  const e: Record<string, unknown> = { ...w };
  for (const k of TEXTFELDER) e[k] = w[k].trim() || (k === "marke" || k === "modell" ? "" : null);
  return e as FahrzeugEingabe;
}

function Gruppe({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <fieldset className="mt-6 first:mt-0">
      <legend className="mb-3 font-semibold">{titel}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

/** Ausgewählte Fotos vor dem Anlegen. Hochgeladen wird erst, wenn es das Fahrzeug gibt. */
function FotoWahl({ fotos, onFotos }: { fotos: File[]; onFotos: (f: File[]) => void }) {
  const eingabe = useRef<HTMLInputElement>(null);
  return (
    <fieldset className="mt-6">
      <legend className="mb-3 font-semibold">Fotos</legend>
      <input ref={eingabe} type="file" accept="image/*" multiple hidden onChange={(e) => { onFotos([...fotos, ...(e.target.files ?? [])]); e.target.value = ""; }} />
      {fotos.length > 0 && (
        <ul className="mb-3 divide-y divide-linie">
          {fotos.map((d, i) => (
            <li key={i} className="flex items-center justify-between gap-3 py-1">
              <span className="min-w-0 truncate text-klein">{d.name}</span>
              <Knopf art="still" symbol={X} nurSymbol onClick={() => onFotos(fotos.filter((_, j) => j !== i))}>{`${d.name} entfernen`}</Knopf>
            </li>
          ))}
        </ul>
      )}
      <Knopf art="neben" symbol={ImagePlus} onClick={() => eingabe.current?.click()}>Fotos wählen</Knopf>
    </fieldset>
  );
}

/** Anlegen (ohne `fahrzeug`) oder Ändern. Reifen, Tank, Motor und HU stehen in den Bereichen darunter. */
function FahrzeugFormular({ fahrzeug, onFertig, onAbbrechen }: { fahrzeug?: Fahrzeug; onFertig: (f: Fahrzeug) => void; onAbbrechen: () => void }) {
  const [anfang] = useState(() => startwerte(fahrzeug));
  const [w, setW] = useState(anfang);
  const [fotos, setFotos] = useState<File[]>([]);
  const form = useRef<HTMLFormElement>(null);
  const neu = useFahrzeugNeu();
  const aendern = useFahrzeugAendern();
  const hochladen = useHochladen();
  const setze = <K extends keyof Werte>(k: K) => (v: Werte[K]) => setW((alt) => ({ ...alt, [k]: v }));

  const f = useFormular(async () => {
    if ((w.saisonVon == null) !== (w.saisonBis == null))
      throw new ApiFehler(400, "", { [w.saisonVon == null ? "saisonVon" : "saisonBis"]: "Bitte beide Monate wählen" });
    if (!fahrzeug) {
      const angelegt = await neu.mutateAsync(alsEingabe(w));
      // Ab hier gibt es das Fahrzeug. Fehler beim Hochladen erscheinen auf seiner Seite, nie legt ein zweiter Klick es neu an.
      hochladen(angelegt.id, fotos);
      hinweis("Fahrzeug angelegt");
      return onFertig(angelegt);
    }
    const alt = alsEingabe(anfang), jetzt = alsEingabe(w);
    const nur = geaendert(jetzt, alt);
    if (!Object.keys(nur).length) return onAbbrechen();
    const gespeichert = await aendern.mutateAsync({ id: fahrzeug.id, ...nur });
    hinweis("Gespeichert");
    onFertig(gespeichert);
  });

  useEffect(() => {
    form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [f.felder]);

  const text = (k: (typeof TEXTFELDER)[number]) => ({ wert: w[k], onWert: setze(k), fehler: f.felder[k] });
  const zahl = (k: "kmStand" | "baujahr" | "leistungPs" | "hubraumCcm" | "zylinder") => ({ wert: w[k], onWert: setze(k), fehler: f.felder[k] });

  return (
    <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); f.senden(); }}>
      <Gruppe titel="Pflichtangaben">
        <Textfeld label="Marke" required autoFocus autoComplete="off" {...text("marke")} />
        <Textfeld label="Modell" required autoComplete="off" {...text("modell")} />
        <Zahlfeld label="Kilometerstand" einheit="km" required {...zahl("kmStand")} />
        <Auswahlfeld label="Kraftstoff" required optionen={TEXTE.kraftstoff} wert={w.kraftstoff} onWert={setze("kraftstoff")} fehler={f.felder.kraftstoff} />
      </Gruppe>
      <Gruppe titel="Fahrzeug">
        <Textfeld label="Kennzeichen" autoComplete="off" {...text("kennzeichen")} />
        <Zahlfeld label="Baujahr" {...zahl("baujahr")} />
        <Datumfeld label="Erstzulassung" wert={w.erstzulassung} onWert={setze("erstzulassung")} fehler={f.felder.erstzulassung} />
        <Auswahlfeld label="Zustandsnote" leer="Keine Angabe" optionen={ZUSTANDSLISTE} wert={w.zustand} onWert={setze("zustand")} fehler={f.felder.zustand} />
        <Textfeld label="Farbe" autoComplete="off" {...text("farbe")} />
        <Textfeld label="Fahrgestellnummer (FIN)" autoComplete="off" {...text("fin")} />
        {(["saisonVon", "saisonBis"] as const).map((k) => (
          <Auswahlfeld key={k} label={k === "saisonVon" ? "Saison von" : "Saison bis"} leer="Keine Saison" optionen={MONATSWAHL}
            wert={w[k] == null ? null : String(w[k])} onWert={(v) => setze(k)(v ? Number(v) : null)} fehler={f.felder[k]} />
        ))}
      </Gruppe>
      <Gruppe titel="Antrieb">
        <Auswahlfeld label="Getriebe" leer="Keine Angabe" optionen={TEXTE.getriebe} wert={w.getriebe} onWert={setze("getriebe")} fehler={f.felder.getriebe} />
        <Zahlfeld label="Leistung" einheit="PS" hilfe={w.leistungPs != null && w.leistungPs > 0 ? `entspricht ${kwAusPs(w.leistungPs)} kW` : undefined} {...zahl("leistungPs")} />
        <Zahlfeld label="Hubraum" einheit="ccm" {...zahl("hubraumCcm")} />
        <Zahlfeld label="Zylinder" {...zahl("zylinder")} />
      </Gruppe>
      <Mehrzeilig label="Notizen" className="mt-6" {...text("notizen")} />
      {!fahrzeug && <FotoWahl fotos={fotos} onFotos={setFotos} />}

      <div className="sticky -bottom-5 -mx-5 mt-6 bg-flaeche px-5 py-4 sm:-bottom-6 sm:-mx-6 sm:px-6">
        {f.meldung && <p role="alert" className="mb-3 text-klein text-faellig">{f.meldung}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Knopf art="neben" onClick={onAbbrechen}>Abbrechen</Knopf>
          <Knopf type="submit" laedt={f.laedt}>{fahrzeug ? "Änderungen speichern" : "Fahrzeug anlegen"}</Knopf>
        </div>
      </div>
    </form>
  );
}

export function AnlegenDialog({ offen, onSchliessen, onAngelegt }: { offen: boolean; onSchliessen: () => void; onAngelegt?: (f: Fahrzeug) => void }) {
  return (
    <Dialog offen={offen} onSchliessen={onSchliessen} titel="Fahrzeug anlegen" breit>
      <FahrzeugFormular onAbbrechen={onSchliessen} onFertig={(f) => { onSchliessen(); onAngelegt?.(f); }} />
    </Dialog>
  );
}

export function AendernDialog({ fahrzeug, offen, onSchliessen }: { fahrzeug: Fahrzeug; offen: boolean; onSchliessen: () => void }) {
  return (
    <Dialog offen={offen} onSchliessen={onSchliessen} titel="Datenblatt bearbeiten" breit>
      <FahrzeugFormular fahrzeug={fahrzeug} onAbbrechen={onSchliessen} onFertig={onSchliessen} />
    </Dialog>
  );
}
