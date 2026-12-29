"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type DragEvent } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, CircleAlert, ImagePlus, Images, LoaderCircle, RotateCw, Star, Trash2, X } from "lucide-react";
import { ApiFehler, MAX_BILD_BYTES, type Fahrzeug } from "@oldtimer/shared";
import { useApi, useBildHochladen, useBildLoeschen, useBilderOrdnen } from "@oldtimer/shared/hooks";
import { fehlerText } from "@oldtimer/shared/formular";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Bestaetigung } from "@/components/ui/dialog";
import { Fahrzeugbild } from "@/components/ui/fahrzeugbild";
import { Abschnittstitel } from "@/components/ui/karte";
import { Knopf } from "@/components/ui/knopf";
import { useSperre } from "@/components/stufe";
import { kl } from "@/lib/klassen";

/* Warteschlange außerhalb der Seite: Sie läuft weiter, wenn das Formular schließt oder man die Seite wechselt. */
type Auftrag = { nr: number; fahrzeugId: string; datei: File; status: "wartet" | "fertig" | "fehler"; fehler?: string; /** Kann ein zweiter Versuch helfen? */ nochmal?: boolean };

let auftraege: Auftrag[] = [];
let naechste = 1;
let kette = Promise.resolve();
const hoerer = new Set<() => void>();
const LEER: Auftrag[] = [];
function setzen(neu: Auftrag[]) {
  auftraege = neu;
  hoerer.forEach((h) => h());
}
const abonnieren = (h: () => void) => { hoerer.add(h); return () => void hoerer.delete(h); };
const aendereAuftrag = (nr: number, teil: Partial<Auftrag>) => setzen(auftraege.map((a) => (a.nr === nr ? { ...a, ...teil } : a)));

/** Die fertigen der letzten Runde zählen nicht mehr mit. */
function ohneAlte(fahrzeugId: string) {
  const offen = auftraege.some((a) => a.fahrzeugId === fahrzeugId && a.status === "wartet");
  return auftraege.filter((a) => offen || a.fahrzeugId !== fahrzeugId || a.status !== "fertig");
}

/** Abgelehnt (4xx) bleibt abgelehnt. Nur Zeitüberschreitung und „zu viele Anfragen“ lohnen einen neuen Versuch. */
const lohntSich = (e: unknown) => !(e instanceof ApiFehler && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429);

/** Hängt einen Auftrag an die Warteschlange. Ein Fehler hält die übrigen Fotos nicht auf. */
function useEinreihen() {
  const { mutateAsync } = useBildHochladen();
  return useCallback((a: Auftrag) => {
    kette = kette.then(async () => {
      try {
        await mutateAsync({ id: a.fahrzeugId, datei: a.datei });
        aendereAuftrag(a.nr, { status: "fertig" });
      } catch (e) {
        aendereAuftrag(a.nr, { status: "fehler", fehler: fehlerText(e), nochmal: lohntSich(e) });
      }
    });
  }, [mutateAsync]);
}

/** Lädt nacheinander hoch. */
export function useHochladen() {
  const einreihen = useEinreihen();
  return useCallback((fahrzeugId: string, dateien: File[]) => {
    const neu = dateien.map((datei): Auftrag =>
      datei.size > MAX_BILD_BYTES
        ? { nr: naechste++, fahrzeugId, datei, status: "fehler", fehler: `Die Datei ist zu groß. Höchstens ${MAX_BILD_BYTES / 1024 / 1024} MB.` }
        : { nr: naechste++, fahrzeugId, datei, status: "wartet" });
    setzen([...ohneAlte(fahrzeugId), ...neu]);
    neu.filter((a) => a.status === "wartet").forEach(einreihen);
  }, [einreihen]);
}

function Fortschritt({ fahrzeugId }: { fahrzeugId: string }) {
  const alle = useSyncExternalStore(abonnieren, () => auftraege, () => LEER).filter((a) => a.fahrzeugId === fahrzeugId);
  const fehler = alle.filter((a) => a.status === "fehler");
  const laufend = alle.filter((a) => a.status !== "fehler");
  const fertig = laufend.filter((a) => a.status === "fertig").length;
  const einreihen = useEinreihen();
  const bereich = useRef<HTMLDivElement>(null);

  function erneut(nr: number) {
    // Stand direkt aus der Warteschlange: Beim zweiten Klick eines Doppelklicks wartet der Auftrag schon.
    const a = auftraege.find((x) => x.nr === nr);
    if (a?.status !== "fehler") return;
    setzen(ohneAlte(fahrzeugId).map((x) => (x.nr === nr ? { ...x, status: "wartet", fehler: undefined } : x)));
    einreihen(a);
    bereich.current?.focus(); // Der Knopf verschwindet, der Fokus soll nicht verloren gehen.
  }

  return (
    <div ref={bereich} tabIndex={-1} aria-live="polite" className="rounded-feld">
      {fertig < laufend.length && (
        <div className="mt-3">
          <p className="mb-1.5 flex items-center gap-2 text-klein font-medium">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Foto {fertig + 1} von {laufend.length} wird hochgeladen
          </p>
          <progress value={fertig} max={laufend.length} aria-label="Hochladen" className="block h-2 w-full appearance-none overflow-hidden rounded-pille bg-linie [&::-moz-progress-bar]:bg-akzent-kraeftig [&::-webkit-progress-bar]:bg-linie [&::-webkit-progress-value]:bg-akzent-kraeftig" />
        </div>
      )}
      {fehler.length > 0 && (
        <ul className="mt-3 space-y-2">
          {fehler.map((a) => (
            <li key={a.nr} className="flex items-start gap-3 rounded-feld bg-flaeche py-2 pr-2 pl-4 [--einsatz:var(--flaeche2)]">
              <CircleAlert className="mt-2.5 size-5 shrink-0 text-faellig" aria-hidden="true" />
              <div className="min-w-0 flex-1 py-1.5">
                <p className="text-klein wrap-anywhere"><span className="font-semibold">{a.datei.name}:</span> {a.fehler}</p>
                {a.nochmal && <Knopf art="neben" symbol={RotateCw} className="mt-2" aria-label={`Erneut versuchen: ${a.datei.name}`} onClick={() => erneut(a.nr)}>Erneut versuchen</Knopf>}
              </div>
              <Knopf art="still" symbol={X} nurSymbol aria-label={`Meldung schließen: ${a.datei.name}`} onClick={() => setzen(auftraege.filter((x) => x.nr !== a.nr))}>Meldung schließen</Knopf>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const hatDateien = (e: DragEvent) => e.dataTransfer.types.includes("Files");

/** Titelbild, weitere Fotos, Hochladen per Auswahl oder Ziehen und die Vollbildansicht. */
export function Bilder({ fahrzeug }: { fahrzeug: Fahrzeug }) {
  const hochladen = useHochladen();
  const eingabe = useRef<HTMLInputElement>(null);
  const [ueber, setUeber] = useState(false);
  const [offen, setOffen] = useState<string | null>(null);
  const ordnen = useBilderOrdnen();
  // Neue Reihenfolge sofort zeigen, noch bevor der Server geantwortet hat.
  const bilder = ordnen.isPending && ordnen.variables.id === fahrzeug.id
    ? ordnen.variables.ids.flatMap((id) => fahrzeug.bilder.find((b) => b.id === id) ?? [])
    : fahrzeug.bilder;
  const name = `${fahrzeug.marke} ${fahrzeug.modell}`;
  const sperre = useSperre();
  const waehlen = () => sperre.neu(fahrzeug.id, () => eingabe.current?.click());

  return (
    <div
      className={kl("rounded-karte outline-offset-4", ueber && "outline-2 outline-text outline-dashed")}
      onDragOver={(e) => { if (hatDateien(e)) { e.preventDefault(); setUeber(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setUeber(false); }}
      onDrop={(e) => { if (!hatDateien(e)) return; e.preventDefault(); setUeber(false); const dateien = [...e.dataTransfer.files]; sperre.neu(fahrzeug.id, () => hochladen(fahrzeug.id, dateien)); }}
    >
      <input ref={eingabe} type="file" accept="image/*" multiple hidden onChange={(e) => { hochladen(fahrzeug.id, [...(e.target.files ?? [])]); e.target.value = ""; }} />
      {bilder.length ? (
        <button type="button" onClick={() => setOffen(bilder[0]!.id)} aria-label={`Titelbild von ${name} groß ansehen`} className="block w-full rounded-karte">
          <Fahrzeugbild fahrzeug={fahrzeug} bild={bilder[0]} sofort sizes="(min-width: 1024px) 45vw, 100vw" className="aspect-[16/11]" />
        </button>
      ) : (
        <Fahrzeugbild fahrzeug={fahrzeug} sizes="100vw" className="aspect-[16/11]" />
      )}
      {bilder.length > 1 && (
        <ul className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-4 xl:grid-cols-5">
          {bilder.slice(1).map((b, i) => (
            <li key={b.id}>
              <button type="button" onClick={() => setOffen(b.id)} aria-label={`Bild ${i + 2} von ${bilder.length} ansehen`} className="block w-full rounded-feld">
                <Fahrzeugbild fahrzeug={fahrzeug} bild={b} sizes="120px" className="aspect-[16/10] !rounded-feld" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {sperre.dialog}
      <Fortschritt fahrzeugId={fahrzeug.id} />
      <Abschnittstitel className="mt-2 !mb-0" symbol={Images} aktion={<Knopf art="neben" symbol={ImagePlus} onClick={waehlen}>Fotos hinzufügen</Knopf>}>
        {ueber ? "Hier ablegen" : bilder.length === 1 ? "1 Foto" : bilder.length ? `${bilder.length} Fotos` : "Keine Fotos"}
      </Abschnittstitel>
      <Vollbild
        fahrzeug={fahrzeug} bilder={bilder} offen={offen} setOffen={setOffen}
        verschieben={(von, nach) => {
          if (ordnen.isPending) return; // nicht sperren statt `disabled`: sonst verliert der Knopf den Fokus
          const ids = bilder.map((b) => b.id);
          ids.splice(nach, 0, ...ids.splice(von, 1));
          ordnen.mutate({ id: fahrzeug.id, ids }, { onError: (e) => hinweis(fehlerText(e), "fehler") });
        }}
      />
    </div>
  );
}

function Vollbild({ fahrzeug, bilder, offen, setOffen, verschieben }: {
  fahrzeug: Fahrzeug;
  bilder: Fahrzeug["bilder"];
  offen: string | null;
  setOffen: (id: string | null) => void;
  verschieben: (von: number, nach: number) => void;
}) {
  const api = useApi();
  const loeschen = useBildLoeschen();
  const ref = useRef<HTMLDialogElement>(null);
  const [fragen, setFragen] = useState(false);
  const i = bilder.findIndex((b) => b.id === offen);
  const bild = bilder[i];
  const sichtbar = !!bild;

  useEffect(() => {
    const d = ref.current;
    if (sichtbar && !d?.open) d?.showModal();
    if (!sichtbar && d?.open) d.close();
  }, [sichtbar]);

  // Wird der Knopf mit dem Fokus am Rand gesperrt, fiele der Fokus aus dem Dialog und die Pfeiltasten wären tot.
  useEffect(() => {
    if (sichtbar && !fragen && !ref.current?.contains(document.activeElement)) ref.current?.focus();
  });

  const blaettern = (um: number) => setOffen(bilder[(i + um + bilder.length) % bilder.length]!.id);
  const knopf = "!text-auf-leiste hover:!bg-auf-leiste/15 focus-visible:outline-auf-leiste";

  return (
    <>
      <dialog
        ref={ref} tabIndex={-1} aria-label={`Fotos von ${fahrzeug.marke} ${fahrzeug.modell}`} onClose={() => setOffen(null)}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") blaettern(-1); if (e.key === "ArrowRight") blaettern(1); }}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-leiste text-auf-leiste open:flex open:flex-col"
      >
        {bild && (
          <>
            <div className="flex items-center justify-between gap-3 p-3">
              <p role="status" className="pl-2 text-klein font-medium">Bild {i + 1} von {bilder.length}{i === 0 && ", Titelbild"}</p>
              <Knopf art="still" className={knopf} symbol={X} nurSymbol autoFocus onClick={() => setOffen(null)}>Schließen</Knopf>
            </div>
            <div className="relative min-h-0 flex-1">
              <img src={api.bildUrl(bild.id, 2000)} alt={`${fahrzeug.marke} ${fahrzeug.modell}, Bild ${i + 1}`} className="absolute inset-0 size-full object-contain" />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1 p-3">
              {bilder.length > 1 && (
                <>
                  <Knopf art="still" className={knopf} symbol={ChevronLeft} nurSymbol onClick={() => blaettern(-1)}>Voriges Bild</Knopf>
                  <Knopf art="still" className={knopf} symbol={ChevronRight} nurSymbol onClick={() => blaettern(1)}>Nächstes Bild</Knopf>
                  <Knopf art="still" className={knopf} symbol={Star} disabled={i === 0} onClick={() => verschieben(i, 0)}>Als Titelbild</Knopf>
                  <Knopf art="still" className={knopf} symbol={ArrowLeft} disabled={i === 0} onClick={() => verschieben(i, i - 1)}>Nach vorn</Knopf>
                  <Knopf art="still" className={knopf} symbol={ArrowRight} disabled={i === bilder.length - 1} onClick={() => verschieben(i, i + 1)}>Nach hinten</Knopf>
                </>
              )}
              <Knopf art="still" className={knopf} symbol={Trash2} onClick={() => setFragen(true)}>Löschen</Knopf>
            </div>
          </>
        )}
      </dialog>
      <Bestaetigung
        offen={fragen} onSchliessen={() => setFragen(false)} titel="Foto löschen?" text="Das Foto wird endgültig gelöscht." knopf="Foto löschen"
        aktion={async () => {
          if (!bild) return;
          const danach = bilder[i + 1] ?? bilder[i - 1];
          await loeschen.mutateAsync(bild.id);
          setOffen(danach?.id ?? null);
          hinweis("Foto gelöscht");
        }}
      />
    </>
  );
}
