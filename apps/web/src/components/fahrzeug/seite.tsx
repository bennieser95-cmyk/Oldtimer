"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CarFront, FileDown, RectangleEllipsis, Route, Trash2 } from "lucide-react";
import { ApiFehler, kmText, saisonText } from "@oldtimer/shared";
import { useApi, useFahrzeug, useFahrzeugLoeschen } from "@oldtimer/shared/hooks";
import { hinweis } from "@oldtimer/shared/hinweis";
import { Seitenkopf } from "@/components/seitenkopf";
import { Chip } from "@/components/ui/auswahl";
import { Bestaetigung } from "@/components/ui/dialog";
import { Knopf, KnopfLink } from "@/components/ui/knopf";
import { Fehlerzustand, Leerzustand, Skeleton } from "@/components/ui/zustand";
import { useSperre } from "@/components/stufe";
import { AufgabenBereich } from "./aufgaben";
import { Bilder } from "./bilder";
import { Datenblatt } from "./datenblatt";
import { DokumenteBereich } from "./dokumente";
import { TankenBereich } from "./tanken";
import { TechnikBereich } from "./technik";
import { TermineBereich } from "./termine";

const Geruest = () => (
  <div aria-busy="true" aria-label="Fahrzeug wird geladen">
    <Skeleton className="mb-6 h-12 w-72 max-w-full" />
    <div className="grid gap-4 lg:grid-cols-2"><Skeleton className="aspect-[16/11]" /><Skeleton className="min-h-80" /></div>
  </div>
);

export function FahrzeugSeite({ id }: { id: string }) {
  const q = useFahrzeug(id);
  const api = useApi();
  const router = useRouter();
  const loeschen = useFahrzeugLoeschen();
  const [fragen, setFragen] = useState(false);
  const [geloescht, setGeloescht] = useState(false);
  const { gesperrt } = useSperre();

  // Nach dem Löschen lädt die Abfrage noch einmal. Ohne `geloescht` blitzt „gibt es nicht“ auf.
  if (!geloescht && q.error instanceof ApiFehler && q.error.status === 404)
    return <Leerzustand symbol={CarFront} titel="Dieses Fahrzeug gibt es nicht" text="Vielleicht wurde es gelöscht, oder die Adresse stimmt nicht." aktion={<KnopfLink href="/garage" symbol={ArrowLeft}>Zur Garage</KnopfLink>} />;
  if (q.isError && !q.data) return <Fehlerzustand fehler={q.error} erneut={q.refetch} />;
  const f = q.data;
  if (!f) return <Geruest />;
  const name = `${f.marke} ${f.modell}`;
  const saison = saisonText(f.saisonVon, f.saisonBis);

  return (
    <>
      <Seitenkopf
        titel={name}
        unter={saison && `Saison: ${saison}`}
        vor={<KnopfLink href="/garage" prefetch art="neben" symbol={ArrowLeft} nurSymbol>Zurück zur Garage</KnopfLink>}
        aktionen={
          <>
            <KnopfLink href={api.mappeUrl(f.id)} prefetch={false} target="_blank" art="neben" symbol={FileDown}>Fahrzeugmappe (PDF)</KnopfLink>
            <Knopf art="neben" symbol={Trash2} onClick={() => setFragen(true)}>Löschen</Knopf>
          </>
        }
      />
      <div className="-mt-3 mb-5 flex flex-wrap gap-2">
        <Chip symbol={Route}>{kmText(f.kmStand)}</Chip>
        {f.kennzeichen && <Chip symbol={RectangleEllipsis}>{f.kennzeichen}</Chip>}
      </div>

      {gesperrt.has(f.id) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-karte bg-flaeche px-5 py-3 [--einsatz:var(--flaeche2)]">
          <p className="min-w-0 flex-1 basis-64">Bei diesem Fahrzeug ist Neues gesperrt. Ansehen, ändern, löschen und exportieren geht weiter.</p>
          <KnopfLink href="/konto#stufen" art="neben">Stufen ansehen</KnopfLink>
        </div>
      )}

      {/* Ab 1024 px zwei etwa gleich hohe Spalten. Darunter lösen sie sich auf und `order` mischt: Technik und Aufgaben vor dem Datenblatt. */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
          <div className="order-1"><Bilder fahrzeug={f} /></div>
          <div className="order-4"><Datenblatt fahrzeug={f} /></div>
          <div className="order-3"><AufgabenBereich fahrzeug={f} /></div>
          <div className="order-5 flex flex-col gap-6"><DokumenteBereich fahrzeug={f} /><TermineBereich fahrzeug={f} /></div>
        </div>
        <div className="order-2 flex min-w-0 flex-col gap-6"><TechnikBereich fahrzeug={f} /><TankenBereich fahrzeug={f} /></div>
      </div>

      <Bestaetigung
        offen={fragen} onSchliessen={() => setFragen(false)} titel={`${name} löschen?`}
        text="Fotos, Aufgaben, Tankungen, Termine, Kosten und Dokumente dieses Fahrzeugs werden mitgelöscht. Das lässt sich nicht rückgängig machen."
        knopf="Fahrzeug löschen"
        aktion={async () => {
          setGeloescht(true);
          try {
            await loeschen.mutateAsync(f.id);
          } catch (e) {
            setGeloescht(false);
            throw e;
          }
          hinweis("Fahrzeug gelöscht");
          router.replace("/garage");
        }}
      />
    </>
  );
}
