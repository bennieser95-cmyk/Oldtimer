/**
 * Zurückgehaltene Belege: andere Layouts, Schriften und Schreibweisen als entwicklung.ts.
 * An ihnen werden Aufbereitung und Regeln nicht angepasst. Nach einer verfehlten Runde: neuer STARTWERT.
 */
import { fotofehler, komma, zufall, type Muster, type Zufall } from "./zeichnen.ts";

export const STARTWERT = 9001;

type Soll = Muster["soll"];
type Tank = { d: string; zeit: string; l: string; p: string; summe: string; steuer: string; netto: string };

const TANKZETTEL: ((t: Tank, z: Zufall) => string[])[] = [
  (t, z) => ["#Freie Tankstelle Waldeck", "Lindenring 8", `Beleg-Nr. ${z.ganz(1000, 9999)}   ${t.d} ${t.zeit}`, "*Diesel   Zp 04", `Menge: ${t.l} Liter`, `Preis: ${t.p} €/Liter`, `Betrag | ${t.summe} €`, `MwSt 19,00% | ${t.steuer}`, `Netto | ${t.netto}`, "Kartenzahlung"],
  (t) => ["#STATION HEIDEKRUG", `Datum ${t.d}   Zeit ${t.zeit}`, "Produkt | Betrag EUR", `SUPER E10  Säule 2 | ${t.summe}`, `${t.l} Ltr x ${t.p}`, `TOTAL EUR | ${t.summe}`, `girocard | ${t.summe}`, `A 19,00% | ${t.steuer}`, "DANKE UND GUTE FAHRT"],
  (t, z) => { const gegeben = `${z.aus([150, 200])},00`; return ["#Tank & Rast Lindenhof", t.d, "Zapfsäule 7", "Kraftstoff Super Plus", `Abgabe ${t.l} l`, `Literpreis ${t.p} EUR`, `zu zahlen: ${t.summe} EUR`, `Bar | ${gegeben}`, "Rückgeld | siehe Kasse"]; },
  (t) => ["#SB-Tanken Moorbach", `${t.d}   ${t.zeit} Uhr`, `Diesel  ${t.l}l  ${t.p} EUR/l`, `Gesamt EUR | ${t.summe}`, `darin MwSt | ${t.steuer}`, "Vielen Dank"],
  (t) => ["#Autohof Rabenstein", "Quittung", `Datum: ${t.d}  Uhrzeit: ${t.zeit}`, "Säule  Sorte        Menge    Preis", `3      Super E5     ${t.l}    ${t.p}`, `Rechnungsbetrag | ${t.summe} EUR`],
];

/** Seit Runde 2: Layouts, die bei keiner Anpassung bekannt waren. */
const NEUE_TANKZETTEL: typeof TANKZETTEL = [
  (t) => ["#Tankhof Silbersee", "Kundenbeleg", `${t.d} / ${t.zeit}`, `Säule 4  Benzin E5  ${t.l} Liter`, `à ${t.p} EUR/Liter`, `Total | ${t.summe} EUR`, `MwSt-Anteil | ${t.steuer}`],
  (t) => ["#Raststation Eichengrund", `Belegdatum ${t.d}`, "Artikel | Betrag", `Diesel Kraftstoff | ${t.summe}`, `  ${t.l} l  *  ${t.p} €/l`, "-------------------------", `SUMME | ${t.summe} €`, "EC-Karte, Zahlung erfolgt"],
  (t) => ["#Mineralöl Krähenberg", "Tankquittung", `Datum ${t.d}`, "Sorte: Super E10", `Liter: ${t.l}`, `EUR/Liter: ${t.p}`, `Endbetrag EUR: ${t.summe}`],
];

export function satz(startwert: number): Muster[] {
  const z = zufall(startwert);
  const datum = () => {
    const [t, m] = [String(z.ganz(1, 28)).padStart(2, "0"), String(z.ganz(1, 11)).padStart(2, "0")];
    const iso = `2026-${m}-${t}`;
    return { iso, d: z.aus([`${t}.${m}.2026`, `${t}.${m}.2026`, `${t}.${m}.26`, iso]) };
  };
  const euro = (cent: number) => komma(cent / 100);
  const beleg = (name: string, zeilen: string[], soll: Soll): Muster => ({
    name,
    zeilen,
    soll,
    schrift: z.aus(["Verdana", "Consolas", "Georgia", "Tahoma", "Lucida Console", "Trebuchet MS", "Calibri"]),
    breite: z.ganz(850, 950),
    groesse: z.ganz(27, 32),
    stoerung: fotofehler(z),
  });

  const tanken = Array.from({ length: 25 }, (_, i) => {
    const { iso, d } = datum();
    const liter = z.ganz(800, 8500) / 100;
    const preis = z.ganz(1579, 2149) / 1000;
    const summe = Math.round(liter * preis * 100);
    const steuer = Math.round((summe * 19) / 119);
    const t = { d, zeit: `${z.ganz(6, 22)}:${z.ganz(10, 59)}`, l: komma(liter), p: komma(preis, 3), summe: euro(summe), steuer: euro(steuer), netto: euro(summe - steuer) };
    return beleg(`z-tank-${i}`, TANKZETTEL[i % TANKZETTEL.length](t, z), { datum: iso, betragCent: summe, art: "tankung", liter });
  });

  const rest = Array.from({ length: 4 }, (_, i) => {
    const { iso, d } = datum();
    const a = z.ganz(2000, 30000), b = z.ganz(1000, 9000);
    const netto = a + b, steuer = Math.round(netto * 0.19), brutto = netto + steuer;
    const soll = (art: Soll["art"], betragCent: number, mitDatum = true): Soll => ({ datum: mitDatum ? iso : null, betragCent, art, liter: null });
    return [
      beleg(`z-werkstatt-${i}`, ["#Autohaus Felsenstein GmbH", `Rechnung ${z.ganz(100, 999)}/2026`, `Datum: ${d}`, "Pos  Bezeichnung | Betrag", `1  Arbeitszeit Vergaser einstellen | ${euro(a)}`, `2  Motoröl 5 l | ${euro(b)}`, `Nettobetrag | ${euro(netto)}`, `zzgl. 19% USt | ${euro(steuer)}`, `Rechnungsbetrag | ${euro(brutto)} €`], soll("werkstatt", brutto)),
      beleg(`z-teile-${i}`, ["#Oldie-Teilekontor Sievers", "Bestellung vom Webshop", ...(i === 3 ? [] : [`Belegdatum: ${d}`]), `Artikel-Nr 7${z.ganz(100, 999)} Zierleiste | ${euro(a)}`, `Artikel-Nr 8${z.ganz(100, 999)} Gummiprofil | ${euro(b)}`, `Zwischensumme | ${euro(netto)}`, "Versandkosten | 0,00", `Gesamtbetrag inkl. MwSt | ${euro(netto)} EUR`], soll("teile", netto, i !== 3)),
      beleg(`z-versicherung-${i}`, ["#Hanseatik Assekuranz", "Versicherungsschein Teilkasko Klassik", `Datum: ${d}`, `Vertragsnummer HK-${z.ganz(10000, 99999)}`, "Zeitraum 01.01.2027 bis 31.12.2027", `Gesamtbeitrag | ${euro(a)} EUR`, "Zahlbar bis 15.01.2027"], soll("versicherung", a)),
      i % 2
        ? beleg(`z-steuer-${i}`, ["#Hauptzollamt Beispielhafen", "Kraftfahrzeugsteuer", `Bescheid vom ${d}`, "für das Fahrzeug MU-AB 12H", "Steuer jährlich ab 01.12.2026", `Zu zahlender Betrag | ${euro(a)} EUR`], soll("steuer", a))
        : beleg(`z-pflege-${i}`, ["#Autopflege Rosental", "Quittung", ...(i === 2 ? [] : [`am ${d}`]), `Lackaufbereitung | ${euro(a)}`, `Lederpflege | ${euro(b)}`, `Summe | ${euro(a + b)} EUR`, "Betrag dankend erhalten"], soll("pflege", a + b, i !== 2)),
    ];
  }).flat();

  // Hier steht ein Wert gar nicht auf dem Beleg: null ist richtig.
  const ohne = [
    beleg("z-ohne-summe", ["#Autohaus Felsenstein GmbH", `Datum: 12.03.2026`, "Arbeitszeit Bremsen prüfen", "Der Betrag folgt mit gesonderter Rechnung."], { datum: "2026-03-12", betragCent: null, art: "werkstatt", liter: null }),
    beleg("z-ohne-liter", ["#SB-Tanken Moorbach", "17.04.2026", "Diesel Säule 2", "Gesamt EUR | 61,20", "Vielen Dank"], { datum: "2026-04-17", betragCent: 6120, art: "tankung", liter: null }),
    beleg("z-unbekannt", ["#Kiosk am Markt", "Zeitschrift | 4,90", "Kaffee | 2,20", "Summe | 7,10 EUR"], { datum: null, betragCent: 710, art: null, liter: null }),
  ];
  const neu = Array.from({ length: 12 }, (_, i) => {
    const { iso, d } = datum();
    const liter = z.ganz(800, 8500) / 100;
    const preis = z.ganz(1579, 2149) / 1000;
    const summe = Math.round(liter * preis * 100);
    const steuer = Math.round((summe * 19) / 119);
    const t = { d, zeit: `${z.ganz(6, 22)}:${z.ganz(10, 59)}`, l: komma(liter), p: komma(preis, 3), summe: euro(summe), steuer: euro(steuer), netto: euro(summe - steuer) };
    return beleg(`z-neu-tank-${i}`, NEUE_TANKZETTEL[i % NEUE_TANKZETTEL.length](t, z), { datum: iso, betragCent: summe, art: "tankung", liter });
  });
  return [...tanken, ...rest, ...ohne, ...neu];
}

export const ZURUECK = satz(STARTWERT);
