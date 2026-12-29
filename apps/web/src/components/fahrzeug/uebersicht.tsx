"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, CarFront, ChevronRight, Droplets, ListChecks, Plus, RotateCw, Route } from "lucide-react";
import {
  anstehend, datumText, durchschnittsverbrauch, gruss, heuteIso, offeneAufgaben, pruefpunkte, tageBis, TEXTE, ueberfaellig, zahlText,
  type Aufgabe, type Fahrzeug, type Termin,
} from "@oldtimer/shared";
import { useAufgaben, useFahrzeuge, useTankungen, useTermine } from "@oldtimer/shared/hooks";
import { authClient } from "@/lib/auth-client";
import { AmpelAnzeige, Balkenanzeige } from "@/components/ui/anzeige";
import { Chip } from "@/components/ui/auswahl";
import { Fahrzeugbild } from "@/components/ui/fahrzeugbild";
import { Abschnittstitel, Karte, Wertkarte } from "@/components/ui/karte";
import { Knopf, KnopfLink } from "@/components/ui/knopf";
import { Fehlerzustand, Leerzustand, Skeleton } from "@/components/ui/zustand";
import { AnlegenDialog } from "./formular";

const MERKEN = "start-fahrzeug";
const HOECHSTENS = 5;

const lesen = () => { try { return localStorage.getItem(MERKEN); } catch { return null; } };
const seit = (tage: number) => (tage === 1 ? "seit 1 Tag überfällig" : `seit ${tage} Tagen überfällig`);

/** Schmal sind die Kacheln zu eng für Zahl und Einheit in einer Zeile. */
const Wert = ({ zahl, einheit }: { zahl: string; einheit?: string }) => (
  <>
    <span className="max-sm:block max-sm:text-abschnitt">{zahl}</span>
    {einheit && <span className="ml-1 text-klein tracking-normal whitespace-nowrap text-text2 max-sm:ml-0 max-sm:block">{einheit}</span>}
  </>
);

function Begruessung() {
  // Auf dem Server läuft noch keine Sitzung, dort steht also immer der Platzhalter. So weicht die Uhrzeit nie ab.
  const { data, isPending } = authClient.useSession();
  if (isPending) return <Skeleton className="mb-6 h-16 w-64 max-w-full" />;
  return (
    <h1 className="mb-6 text-titel wrap-anywhere lg:text-anzeige">
      <span className="block text-text2">{gruss(new Date().getHours())}{data && ","}</span>
      {data?.user.name}
    </h1>
  );
}

export function Uebersicht() {
  const q = useFahrzeuge();
  const router = useRouter();
  const [anlegen, setAnlegen] = useState(false);

  function inhalt() {
    if (q.isPending)
      return <div aria-busy="true" aria-label="Start wird geladen" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]"><Skeleton className="aspect-[16/11]" /><Skeleton className="min-h-64" /></div>;
    if (q.isError && !q.data) return <Fehlerzustand fehler={q.error} erneut={q.refetch} />;
    if (!q.data.length)
      return <Leerzustand symbol={CarFront} titel="Noch kein Fahrzeug" text="Stell deinen ersten Oldtimer in die Garage. Dann siehst du hier Tank, Zustand, Aufgaben und Termine." aktion={<Knopf symbol={Plus} onClick={() => setAnlegen(true)}>Fahrzeug anlegen</Knopf>} />;
    return <Inhalt autos={q.data} />;
  }

  return (
    <>
      <Begruessung />
      {inhalt()}
      <AnlegenDialog offen={anlegen} onSchliessen={() => setAnlegen(false)} onAngelegt={(f) => router.push(`/garage/${f.id}`)} />
    </>
  );
}

function Inhalt({ autos }: { autos: Fahrzeug[] }) {
  const [gewaehlt, setGewaehlt] = useState(lesen);
  const f = autos.find((a) => a.id === gewaehlt) ?? autos[0]!;
  const tankungen = useTankungen(f.id);
  const termine = useTermine();
  const verbrauch = durchschnittsverbrauch(tankungen.data ?? []);
  const naechster = anstehend(termine.data ?? []).find((t) => t.fahrzeugId === f.id);
  const spaet = ueberfaellig(termine.data ?? []).find((t) => t.fahrzeugId === f.id);
  const termin = spaet ?? naechster;

  function waehlen(id: string) {
    setGewaehlt(id);
    try { localStorage.setItem(MERKEN, id); } catch { /* Speicher gesperrt: gilt dann nur jetzt. */ }
  }

  return (
    // Unter 15rem (sehr große Schrift am Handy) steht alles untereinander.
    <div className="@container">
      {autos.length > 1 && (
        <div role="group" aria-label="Fahrzeug wählen" className="mb-4 flex flex-wrap gap-2">
          {autos.map((a) => <Chip key={a.id} aktiv={a.id === f.id} onClick={() => waehlen(a.id)}>{a.marke} {a.modell}</Chip>)}
        </div>
      )}

      {/* Schmal wie in Konzept.jpg: Balken neben den Werten, darunter das Foto. Breit: Foto, Balken, Werte. */}
      <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-4 @max-[15rem]:grid-cols-1 lg:grid-cols-[minmax(0,1fr)_6rem_20rem]">
        <Balkenanzeige prozent={f.tankstandPct} titel="Tank" className="@max-[15rem]:justify-self-center lg:col-start-2 lg:row-start-1" />
        <div className="flex min-w-0 flex-col gap-4 lg:col-start-3 lg:row-start-1">
          <div className="grid grid-cols-2 gap-3 @max-[15rem]:grid-cols-1 sm:gap-4">
            <Wertkarte symbol={Route} wert={<Wert zahl={zahlText(f.kmStand)} einheit="km" />} titel="Kilometer" className="max-sm:!p-4" />
            <Wertkarte symbol={Droplets} wert={<Wert zahl={verbrauch == null ? "–" : zahlText(verbrauch, 1)} einheit={verbrauch == null ? undefined : "l/100 km"} />} titel="Verbrauch" className="max-sm:!p-4" />
          </div>
          {tankungen.isError && !tankungen.data && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-2">
              <p className="min-w-0 text-klein text-faellig">Verbrauch konnte nicht geladen werden.</p>
              <Knopf art="neben" symbol={RotateCw} onClick={() => tankungen.refetch()}>Erneut versuchen</Knopf>
            </div>
          )}
          <Karte className="lg:hidden">
            {termine.isPending ? <Skeleton className="h-12" /> : termine.isError && !termine.data ? (
              <div role="alert">
                <p className="mb-2 text-klein text-faellig">Termine konnten nicht geladen werden.</p>
                <Knopf art="neben" symbol={RotateCw} onClick={() => termine.refetch()}>Erneut versuchen</Knopf>
              </div>
            ) : (
              <>
                <p className="text-klein text-text2">{spaet ? "Überfälliger Termin" : "Nächster Termin"}</p>
                <p className="font-semibold wrap-break-word hyphens-auto">{termin?.titel ?? "Nichts geplant"}</p>
                {termin && <p className={spaet ? "text-klein font-semibold text-faellig" : "text-klein text-text2"}>{datumText(termin.datum)}{spaet && `, ${seit(-tageBis(termin.datum))}`}</p>}
              </>
            )}
          </Karte>
          <Karte className="hidden lg:block">
            <h2 className="mb-1 text-abschnitt">Zustand</h2>
            <Zustand fahrzeug={f} />
          </Karte>
        </div>
        <div className="relative col-span-2 self-start @max-[15rem]:col-span-1 lg:col-span-1 lg:self-stretch lg:col-start-1 lg:row-start-1">
          <Fahrzeugbild fahrzeug={f} sofort sizes="(min-width: 1024px) calc(100vw - 31rem), 100vw" className="aspect-[16/11] lg:aspect-auto lg:h-full" />
          <KnopfLink href={`/garage/${f.id}`} prefetch art="pille" symbol={CarFront} className="absolute inset-x-4 bottom-4 mx-auto max-w-xs focus-visible:outline-auf-leiste @max-[15rem]:static @max-[15rem]:mt-3 @max-[15rem]:flex @max-[15rem]:pr-3 @max-[15rem]:focus-visible:outline-text">Zum Fahrzeug</KnopfLink>
        </div>
        <Karte className="col-span-2 @max-[15rem]:col-span-1 lg:hidden">
          <h2 className="mb-1 text-abschnitt">Zustand</h2>
          <Zustand fahrzeug={f} />
        </Karte>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:items-start">
        <Aufgaben autos={autos} />
        <Termine autos={autos} q={termine} />
      </div>
    </div>
  );
}

const Zustand = ({ fahrzeug }: { fahrzeug: Fahrzeug }) => (
  <ul className="divide-y divide-linie">
    {pruefpunkte(fahrzeug).map((p) => (
      <li key={p.schluessel} className="py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <span className="min-w-0 font-medium wrap-break-word hyphens-auto">{p.titel}</span>
          <AmpelAnzeige ampel={p.ampel} />
        </div>
        <p className="text-klein text-text2">{p.hinweis}</p>
      </li>
    ))}
  </ul>
);

type Abfrage<T> = { data?: T[]; isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown };

/** Eine Liste über alle Fahrzeuge mit Lade-, Fehler- und Leerzustand. Jede Zeile führt zum Fahrzeug. */
function Liste<T extends Aufgabe | Termin>({ q, eintraege, autos, faellig, leer, rest }: {
  q: Abfrage<T>;
  eintraege: T[];
  autos: Fahrzeug[];
  faellig: (e: T) => string | null | undefined;
  leer: string;
  rest: (anzahl: number) => ReactNode;
}) {
  if (q.isPending) return <Skeleton className="h-48" />;
  if (q.isError && !q.data) return <Fehlerzustand fehler={q.error} erneut={q.refetch} />;
  if (!eintraege.length) return <Karte><p className="text-text2">{leer}</p></Karte>;
  return (
    <Karte className="py-2">
      <ul className="divide-y divide-linie">
        {eintraege.slice(0, HOECHSTENS).map((e) => {
          const auto = autos.find((a) => a.id === e.fahrzeugId);
          const datum = faellig(e);
          const tage = datum ? tageBis(datum) : null;
          const zuSpaet = tage != null && tage < 0;
          return (
            <li key={e.id}>
              <Link href={`/garage/${e.fahrzeugId}`} prefetch className="group flex min-h-14 items-center gap-3 rounded-feld py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium wrap-break-word hyphens-auto group-hover:underline">{e.titel}</span>
                  <span className="block text-klein text-text2">
                    {auto && `${auto.marke} ${auto.modell}`}{"prioritaet" in e && `, Priorität ${TEXTE.prioritaet[e.prioritaet].toLowerCase()}`}
                  </span>
                  {datum && (
                    <span className={zuSpaet ? "block text-klein font-semibold text-faellig" : "block text-klein text-text2"}>
                      {datumText(datum)}{"uhrzeit" in e && e.uhrzeit && `, ${e.uhrzeit} Uhr`}{zuSpaet && `, ${seit(-tage)}`}
                    </span>
                  )}
                </span>
                {zuSpaet && <AmpelAnzeige ampel="faellig" className="@max-[15rem]:!hidden" />}
                <ChevronRight className="size-5 shrink-0 text-text2 @max-[15rem]:hidden" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
      {eintraege.length > HOECHSTENS && <p className="border-t border-linie py-3 text-klein text-text2">{rest(eintraege.length - HOECHSTENS)}</p>}
    </Karte>
  );
}

function Aufgaben({ autos }: { autos: Fahrzeug[] }) {
  const q = useAufgaben();
  const heute = heuteIso();
  const zuSpaet = (a: Aufgabe) => Number(!!a.faelligAm && a.faelligAm < heute);
  // Stabile Sortierung: Überfälliges nach vorn, sonst bleibt die Reihenfolge nach Priorität.
  const offen = offeneAufgaben(q.data ?? []).sort((a, b) => zuSpaet(b) - zuSpaet(a));
  return (
    <section>
      <Abschnittstitel symbol={ListChecks}>Offene Aufgaben</Abschnittstitel>
      <Liste q={q} eintraege={offen} autos={autos} faellig={(a) => a.faelligAm} leer="Keine offenen Aufgaben. Neue legst du beim Fahrzeug an." rest={(n) => `Und ${n} weitere bei den Fahrzeugen.`} />
    </section>
  );
}

function Termine({ autos, q }: { autos: Fahrzeug[]; q: Abfrage<Termin> }) {
  const alle = [...ueberfaellig(q.data ?? []), ...anstehend(q.data ?? [])];
  return (
    <section>
      <Abschnittstitel symbol={CalendarDays} aktion={<KnopfLink href="/termine" art="still">Alle Termine</KnopfLink>}>Nächste Termine</Abschnittstitel>
      <Liste q={q} eintraege={alle} autos={autos} faellig={(t) => t.datum} leer="Keine Termine geplant." rest={(n) => `Und ${n} weitere unter Termine.`} />
    </section>
  );
}
