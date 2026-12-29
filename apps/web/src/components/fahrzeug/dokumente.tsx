"use client";

import { useRef, useState } from "react";
import { FileText, Folder, Image as Bildsymbol, Pencil, Upload } from "lucide-react";
import { ApiFehler, datumText, DOKUMENT_MIMES, FRIST, heuteIso, mitFrist, MAX_DOKUMENT_BYTES, TEXTE, zahlText, type Dokument, type Fahrzeug } from "@oldtimer/shared";
import { useApi, useDokumentAendern, useDokumente, useDokumentNeu, useEintragLoeschen } from "@oldtimer/shared/hooks";
import { useFormular } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Formular, Laden, useDialog } from "@/components/eintraege/gemeinsam";
import { Dialog } from "@/components/ui/dialog";
import { Auswahlfeld, Textfeld } from "@/components/ui/feld";
import { Abschnittstitel, Karte } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { useSperre } from "@/components/stufe";
import { kl } from "@/lib/klassen";

const groesse = (b: number) => (b < 1024 * 1024 ? `${zahlText(Math.max(1, Math.round(b / 1024)))} KB` : `${zahlText(b / 1024 / 1024, 1)} MB`);
const dateiart = (mime: string) => (mime === "application/pdf" ? "PDF" : mime.replace("image/", "").toUpperCase());

/** Neu (mit `datei`) oder umbenennen (mit `eintrag`). */
function Inhalt({ eintrag, datei, fahrzeugId, onFertig }: { eintrag?: Dokument; datei?: File; fahrzeugId: string; onFertig: () => void }) {
  const [titel, setTitel] = useState(eintrag?.titel ?? datei?.name.replace(/\.[^.]+$/, "").slice(0, 120) ?? "");
  const [art, setArt] = useState<Dokument["art"] | null>(eintrag?.art ?? null);
  const neu = useDokumentNeu(), aendern = useDokumentAendern(), loeschen = useEintragLoeschen("dokumente");
  const f = useFormular(async () => {
    if (eintrag) await aendern.mutateAsync({ id: eintrag.id, titel, art: art! });
    else await neu.mutateAsync({ fahrzeugId, titel, art: art!, datei: datei! });
    hinweis(eintrag ? "Gespeichert" : "Dokument hochgeladen");
    onFertig();
  });
  return (
    <Formular f={f} knopf={eintrag ? "Änderungen speichern" : "Dokument hochladen"} onFertig={onFertig}
      loeschen={eintrag && { titel: "Dokument löschen?", text: `„${eintrag.titel}“ und die Datei werden endgültig gelöscht.`, aktion: () => loeschen.mutateAsync(eintrag.id) }}>
      {datei && <p className="text-klein break-all text-text2 sm:col-span-2">{datei.name}, {groesse(datei.size)}</p>}
      {f.felder.datei && <p role="alert" className="text-klein text-faellig sm:col-span-2">{f.felder.datei}</p>}
      <Textfeld className="sm:col-span-2" label="Titel" required autoFocus autoComplete="off" wert={titel} onWert={setTitel} fehler={f.felder.titel} />
      <Auswahlfeld className="sm:col-span-2" label="Art" required optionen={TEXTE.dokument} wert={art} onWert={setArt} fehler={f.felder.art} />
    </Formular>
  );
}

export function DokumenteBereich({ fahrzeug }: { fahrzeug: Fahrzeug }) {
  const q = useDokumente(fahrzeug.id);
  const api = useApi();
  const d = useDialog<{ eintrag?: Dokument; datei?: File }>();
  const sperre = useSperre();
  const eingabe = useRef<HTMLInputElement>(null);
  const [ueber, setUeber] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);

  function waehlen(dateien: FileList | null) {
    const datei = dateien?.[0];
    if (!datei) return;
    const falsch = !(DOKUMENT_MIMES as readonly string[]).includes(datei.type) ? "Dieser Dateityp geht nicht. Erlaubt sind PDF, JPEG, PNG und WebP."
      : datei.size > MAX_DOKUMENT_BYTES ? `Die Datei ist zu groß. Erlaubt sind ${MAX_DOKUMENT_BYTES / 1024 / 1024} MB.`
      : null;
    setFehler(falsch);
    if (falsch) return;
    if (dateien.length > 1) hinweis("Bitte einzeln hochladen. Hier ist die erste Datei.");
    d.oeffnen({ datei });
  }

  /** Der Server liefert die Datei zum Speichern aus. Zum Ansehen wird sie in einem neuen Tab gezeigt. */
  async function oeffnen(dok: Dokument) {
    const tab = window.open("", "_blank");
    try {
      // Die Frist gilt auch für das Lesen des Inhalts.
      const inhalt = await mitFrist(FRIST.lang, async (signal) => {
        const r = await fetch(api.dokumentUrl(dok.id), { signal });
        if (!r.ok) throw new Error();
        return r.blob();
      });
      const adresse = URL.createObjectURL(inhalt);
      if (tab) tab.location.href = adresse;
      else location.href = api.dokumentUrl(dok.id);
    } catch (e) {
      tab?.close();
      hinweis(e instanceof ApiFehler ? e.message : "Die Datei konnte nicht geöffnet werden.", "fehler");
    }
  }

  return (
    <section
      aria-label="Dokumente"
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setUeber(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setUeber(false); }}
      onDrop={(e) => { e.preventDefault(); setUeber(false); const dateien = e.dataTransfer.files; sperre.neu(fahrzeug.id, () => waehlen(dateien)); }}
    >
      <Abschnittstitel symbol={Folder}>Dokumente</Abschnittstitel>
      <Laden q={q}>
        {(dokumente) => (
          <Karte className={kl("py-2", ueber && "outline-2 outline-text outline-dashed")}>
            {dokumente.length > 0 && (
              <ul className="divide-y divide-linie">
                {dokumente.map((dok) => {
                  const S = dok.mime === "application/pdf" ? FileText : Bildsymbol;
                  return (
                    <li key={dok.id} className="flex items-center gap-2 py-2">
                      <button type="button" onClick={() => oeffnen(dok)} className="group flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-feld text-left">
                        <span className="grid size-11 shrink-0 place-items-center rounded-pille bg-flaeche2"><S className="size-5" aria-hidden="true" /></span>
                        <span className="min-w-0">
                          <span className="block font-medium break-words group-hover:underline">{dok.titel}</span>
                          <span className="block text-klein text-text2">{TEXTE.dokument[dok.art]} · {dateiart(dok.mime)} · {groesse(dok.groesse)} · {datumText(heuteIso(new Date(dok.erstelltAm)))}</span>
                        </span>
                      </button>
                      <Knopf art="still" symbol={Pencil} nurSymbol onClick={() => d.oeffnen({ eintrag: dok })}>{`${dok.titel} umbenennen oder löschen`}</Knopf>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className={kl("flex flex-col items-center gap-2 py-4 text-center", dokumente.length > 0 && "border-t border-linie")}>
              <Knopf art="neben" symbol={Upload} onClick={() => sperre.neu(fahrzeug.id, () => eingabe.current?.click())}>Dokument hochladen</Knopf>
              <p className="text-klein text-text2">PDF oder Bild bis {MAX_DOKUMENT_BYTES / 1024 / 1024} MB, auch per Ziehen</p>
              {fehler && <p role="alert" className="text-klein text-faellig">{fehler}</p>}
            </div>
          </Karte>
        )}
      </Laden>
      {sperre.dialog}
      <input ref={eingabe} type="file" accept={DOKUMENT_MIMES.join(",")} hidden onChange={(e) => { waehlen(e.target.files); e.target.value = ""; }} />
      <Dialog offen={d.offen} onSchliessen={d.schliessen} titel={d.eintrag?.eintrag ? "Dokument ändern" : "Dokument hochladen"}>
        <Inhalt {...d.eintrag} fahrzeugId={fahrzeug.id} onFertig={d.schliessen} />
      </Dialog>
    </section>
  );
}
