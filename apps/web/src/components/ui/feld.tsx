"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, Eye, EyeOff, type LucideIcon } from "lucide-react";
import { zahlLesen } from "@oldtimer/shared";
import { kl } from "@/lib/klassen";

const EINGABE =
  "w-full min-h-12 rounded-feld bg-einsatz px-4 text-base text-text placeholder:text-text2 " +
  "outline-offset-0 aria-invalid:outline-2 aria-invalid:outline-faellig disabled:opacity-50";

type Rahmen = { label: string; fehler?: string; hilfe?: string; className?: string };

function Rahmen({ label, fehler, hilfe, className, pflicht, children }: Rahmen & { pflicht?: boolean; children: (p: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  const text = fehler ?? hilfe;
  return (
    <div className={kl("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 block text-klein font-medium">
        {label}
        {pflicht === false && <span className="font-normal text-text2"> (freiwillig)</span>}
      </label>
      {children({ id, "aria-invalid": fehler ? true : undefined, "aria-describedby": text ? `${id}-text` : undefined })}
      {text && <p id={`${id}-text`} role={fehler ? "alert" : undefined} className={kl("mt-1.5 text-klein", fehler ? "text-faellig" : "text-text2")}>{text}</p>}
    </div>
  );
}

type TextfeldProps = Rahmen & Omit<ComponentProps<"input">, "value" | "onChange" | "className"> & {
  wert: string;
  onWert: (wert: string) => void;
  symbol?: LucideIcon;
  /** Kurzer Zusatz rechts im Feld, z. B. „km“. */
  einheit?: string;
};

/** Text, E-Mail, Suche, Uhrzeit (`type="time"`) und Passwort (mit Knopf zum Anzeigen). */
export function Textfeld({ label, fehler, hilfe, className, wert, onWert, symbol: S, einheit, type = "text", ...rest }: TextfeldProps) {
  const [sichtbar, setSichtbar] = useState(false);
  const passwort = type === "password";
  return (
    <Rahmen {...{ label, fehler, hilfe, className }}>
      {(p) => (
        <span className="relative block">
          {S && <S className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-text2" aria-hidden="true" />}
          <input {...p} {...rest} type={passwort && sichtbar ? "text" : type} value={wert} onChange={(e) => onWert(e.target.value)} className={kl(EINGABE, S && "pl-12", (passwort || einheit) && "pr-14")} />
          {einheit && <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-klein text-text2">{einheit}</span>}
          {passwort && (
            <button type="button" aria-pressed={sichtbar} aria-label="Passwort anzeigen" onClick={() => setSichtbar(!sichtbar)} className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-feld text-text2 hover:text-text">
              {sichtbar ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
            </button>
          )}
        </span>
      )}
    </Rahmen>
  );
}

/** Beträge mit zwei Stellen: 95,4 € wird „95,40“. */
const alsText = (n: number | null | undefined, einheit?: string) =>
  n == null || Number.isNaN(n) ? "" : String(n).replace(".", ",").replace(/,\d$/, einheit === "€" ? "$&0" : "$&");

/**
 * Zahl in deutscher oder englischer Schreibweise. Leer meldet null, Unlesbares meldet NaN,
 * damit die Prüfung mit „Bitte eine Zahl angeben“ antwortet, statt die Eingabe still zu verwerfen.
 */
export function Zahlfeld({ wert, onWert, ...rest }: Omit<TextfeldProps, "wert" | "onWert" | "type"> & { wert: number | null | undefined; onWert: (wert: number | null) => void }) {
  const lesen = (t: string) => (t.trim() ? (zahlLesen(t) ?? NaN) : null);
  const [text, setText] = useState(alsText(wert, rest.einheit));
  // Nur übernehmen, wenn der Wert von außen kommt. Sonst würde „2,“ beim Tippen zu „2“.
  if (!Object.is(lesen(text), wert ?? null)) setText(alsText(wert, rest.einheit));
  return <Textfeld {...rest} inputMode="decimal" autoComplete="off" wert={text} onWert={(t) => { setText(t); onWert(lesen(t)); }} />;
}

/** Datum als „JJJJ-MM-TT“ oder null. */
export function Datumfeld({ wert, onWert, ...rest }: Omit<TextfeldProps, "wert" | "onWert" | "type"> & { wert: string | null | undefined; onWert: (wert: string | null) => void }) {
  return <Textfeld {...rest} type="date" wert={wert ?? ""} onWert={(t) => onWert(t || null)} />;
}

/**
 * `optionen` ist direkt ein Objekt aus TEXTE, z. B. TEXTE.getriebe. Mit `leer` ist „nichts gewählt“ erlaubt.
 * Eigene Liste statt <select>. Der Fokus bleibt auf dem Feld, die Tasten wirken wie bei einem <select>.
 */
export function Auswahlfeld<W extends string>({ label, fehler, hilfe, className, wert, onWert, optionen, leer, required }: Rahmen & {
  wert: W | null | undefined;
  onWert: (wert: W | null) => void;
  optionen: Readonly<Record<W, string>>;
  leer?: string;
  required?: boolean;
}) {
  const id = useId(), liste = useRef<HTMLDivElement>(null), getippt = useRef({ text: "", zeit: 0 });
  const [offen, setOffen] = useState(false), [aktiv, setAktiv] = useState(0);
  const zeilen: [W | null, string][] = [...(leer != null ? [[null, leer] as [null, string]] : []), ...(Object.entries(optionen) as [W, string][])];
  const gewaehlt = zeilen.findIndex(([w]) => w === (wert ?? null));

  useEffect(() => { if (offen) document.getElementById(`${id}-${aktiv}`)?.scrollIntoView({ block: "nearest" }); }, [offen, aktiv, id]);

  function waehlen(i: number) {
    if (zeilen[i] && i !== gewaehlt) onWert(zeilen[i][0]);
    liste.current?.hidePopover();
  }

  function taste(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey) return;
    const jetzt = offen ? aktiv : Math.max(0, gewaehlt), letzte = zeilen.length - 1;
    const pfeil = { ArrowDown: jetzt + 1, ArrowUp: jetzt - 1, Home: 0, End: letzte, PageDown: jetzt + 5, PageUp: jetzt - 5 }[e.key];
    const suche = getippt.current, sucht = e.key !== " " || (suche.text !== "" && e.timeStamp - suche.zeit < 600);
    if (e.key === "Tab") { if (offen) waehlen(aktiv); return; }
    if (e.key === "Enter" || (e.key === " " && !sucht)) {
      e.preventDefault();
      if (offen) return waehlen(aktiv);
      liste.current?.showPopover();
    } else if (pfeil !== undefined) {
      e.preventDefault();
      if (!offen) liste.current?.showPopover();
      // Der erste Pfeil öffnet nur und zeigt die jetzige Wahl.
      setAktiv(offen || !e.key.startsWith("Arrow") ? Math.min(letzte, Math.max(0, pfeil)) : jetzt);
    } else if (e.key.length === 1) {
      e.preventDefault();
      // Anfangsbuchstaben springen zum passenden Eintrag, derselbe Buchstabe noch einmal zum nächsten.
      const text = (e.timeStamp - suche.zeit < 600 ? suche.text : "") + e.key.toLowerCase();
      getippt.current = { text, zeit: e.timeStamp };
      const gleich = [...text].every((z) => z === text[0]), ab = gleich ? jetzt + 1 : jetzt;
      const treffer = zeilen.map((_, n) => (ab + n) % zeilen.length).find((i) => zeilen[i]![1].toLowerCase().startsWith(gleich ? text[0]! : text));
      if (!offen) liste.current?.showPopover();
      setAktiv(treffer ?? jetzt);
    }
  }

  return (
    <Rahmen {...{ label, fehler, hilfe, className }}>
      {(p) => (
        <>
          <button
            {...p} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={offen} aria-controls={id} aria-required={required}
            aria-activedescendant={offen ? `${id}-${aktiv}` : undefined} popoverTarget={id} style={{ anchorName: `--${id}` }}
            onKeyDown={taste} onKeyUp={(e) => { if (e.key === " ") e.preventDefault(); }}
            className={kl(EINGABE, "flex items-center gap-3 text-left", gewaehlt < 0 || !wert ? "text-text2" : "")}
          >
            <span className="min-w-0 flex-1 truncate">{zeilen[gewaehlt]?.[1] ?? "Bitte wählen"}</span>
            <ChevronDown className={kl("size-5 shrink-0 text-text2 transition-[rotate] duration-150", offen && "rotate-180")} aria-hidden="true" />
          </button>
          <div
            ref={liste} id={id} popover="auto" role="listbox" aria-label={label} style={{ positionAnchor: `--${id}` }}
            onBeforeToggle={(e) => { const auf = e.newState === "open"; setOffen(auf); if (auf) setAktiv(Math.max(0, gewaehlt)); }}
            className="klappliste rounded-karte bg-flaeche p-1.5 text-text shadow-xl ring-1 ring-linie"
          >
            {zeilen.map(([w, t], i) => (
              <div
                key={w ?? ""} id={`${id}-${i}`} role="option" aria-selected={i === gewaehlt}
                onPointerDown={(e) => e.preventDefault()} onPointerMove={() => { if (i !== aktiv) setAktiv(i); }} onClick={() => waehlen(i)}
                className={kl("flex min-h-11 cursor-pointer items-center gap-3 rounded-feld py-2 pr-2.5 pl-3.5", i === aktiv && "bg-flaeche2", i === gewaehlt && "font-semibold")}
              >
                <span className="min-w-0 flex-1 break-words">{t}</span>
                {i === gewaehlt && <span className="grid size-6 shrink-0 place-items-center rounded-pille bg-akzent text-auf-akzent"><Check className="size-4" aria-hidden="true" /></span>}
              </div>
            ))}
          </div>
        </>
      )}
    </Rahmen>
  );
}

export function Mehrzeilig({ label, fehler, hilfe, className, wert, onWert, ...rest }: Rahmen & Omit<ComponentProps<"textarea">, "value" | "onChange" | "className"> & { wert: string; onWert: (wert: string) => void }) {
  return (
    <Rahmen {...{ label, fehler, hilfe, className }}>
      {(p) => <textarea rows={4} {...p} {...rest} value={wert} onChange={(e) => onWert(e.target.value)} className={kl(EINGABE, "block resize-y py-3")} />}
    </Rahmen>
  );
}

/** Ja oder Nein, z. B. „Vollgetankt“. */
export function Schalter({ label, wert, onWert, hilfe }: { label: string; wert: boolean; onWert: (wert: boolean) => void; hilfe?: string }) {
  return (
    <label className="flex min-h-12 items-center justify-between gap-4">
      <span><span className="block font-medium">{label}</span>{hilfe && <span className="block text-klein text-text2">{hilfe}</span>}</span>
      <input type="checkbox" role="switch" checked={wert} onChange={(e) => onWert(e.target.checked)} className="peer sr-only" />
      <span className="relative h-8 w-13 shrink-0 rounded-pille bg-linie ring-1 ring-text2 transition-colors duration-150 ring-inset peer-checked:bg-akzent peer-checked:ring-transparent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-text after:absolute after:top-1 after:left-1 after:size-6 after:rounded-pille after:bg-flaeche after:shadow-sm after:transition-transform after:duration-150 peer-checked:after:translate-x-5 peer-checked:after:bg-auf-akzent" aria-hidden="true" />
    </label>
  );
}
