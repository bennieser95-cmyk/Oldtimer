import { fotofehler, komma, zufall, type Muster } from "./zeichnen.ts";

const soll = (datum: string | null, betragCent: number | null, art: Muster["soll"]["art"], liter: number | null = null) => ({ datum, betragCent, art, liter });

const TANKE = (datum: string, sorte: string, menge: string, preis: string, summe: string) => [
  "#Tankstelle Musterfeld", "Birkenweg 4, 12345 Beispielstadt", `Datum: ${datum}   14:32`, "Säule 3", `${sorte} | ${summe} EUR`,
  `${menge} l x ${preis} EUR/l`, `Summe | ${summe} EUR`, `enthaltene MwSt 19% | 9,99 EUR`, `Bar gegeben | 100,00 EUR`, "Vielen Dank!",
];
const WERKSTATT = [
  "#Kfz-Werkstatt Hollerbach", "Meisterbetrieb - Am Anger 12", "Rechnung Nr. 2026-0413", "Rechnungsdatum: 14.04.2026", "Leistungsdatum: 09.04.2026",
  "Arbeitslohn 3,5 AW | 210,00", "Bremsbeläge vorne | 64,90", "Bremsflüssigkeit | 18,50", "Netto | 293,40", "MwSt 19% | 55,75",
  "Gesamtbetrag | 349,15 EUR", "Zahlbar bis 28.04.2026",
];

export const ENTWICKLUNG: Muster[] = [
  { name: "tank-gerade", schrift: "Courier New", breite: 800, zeilen: TANKE("03.06.2026", "Super E5", "42,13", "1,859", "78,32"), soll: soll("2026-06-03", 7832, "tankung", 42.13) },
  { name: "tank-schraeg", schrift: "Arial", breite: 800, stoerung: { schraeg: 3 }, zeilen: TANKE("21.08.2026", "Diesel", "55,02", "1,699", "93,48"), soll: soll("2026-08-21", 9348, "tankung", 55.02) },
  { name: "tank-dunkel", schrift: "Courier New", breite: 800, stoerung: { dunkel: 0.3 }, zeilen: TANKE("11.05.26", "Super E10", "31,40", "1,789", "56,17"), soll: soll("2026-05-11", 5617, "tankung", 31.4) },
  { name: "werkstatt", zeilen: WERKSTATT, soll: soll("2026-04-14", 34915, "werkstatt") },
  { name: "werkstatt-knitter", stoerung: { knitter: 4 }, zeilen: WERKSTATT, soll: soll("2026-04-14", 34915, "werkstatt") },
  { name: "werkstatt-rauschen", schrift: "Times New Roman", groesse: 32, stoerung: { rauschen: 60 }, zeilen: WERKSTATT, soll: soll("2026-04-14", 34915, "werkstatt") },
  { name: "teile", zeilen: ["#Autoteile Brunnwald Versand", "Rechnung", "Datum: 2026-02-17", "Art.-Nr. 4411 Zündkerzen 4x | 27,60", "Art.-Nr. 9020 Keilriemen | 14,95", "Versandkosten | 5,90", "Gesamtsumme | 48,45 EUR", "inkl. 19% MwSt | 7,74 EUR"], soll: soll("2026-02-17", 4845, "teile") },
  { name: "teile-klein", stoerung: { klein: 560 }, zeilen: ["#Ersatzteilhandel Quast", "Belegdatum 30.09.2026", "Auspuffdichtung | 8,20", "Ölfilter | 11,30", "Summe EUR | 19,50", "Gegeben | 20,00", "Rückgeld | 0,50"], soll: soll("2026-09-30", 1950, "teile") },
  { name: "versicherung", zeilen: ["#Nordlicht Versicherung AG", "Beitragsrechnung Oldtimer-Haftpflicht", "Rechnungsdatum: 02.01.2026", "Versicherungszeitraum 01.02.2026 bis 31.01.2027", "Beitrag netto | 156,30", "Versicherungsteuer 19% | 29,70", "Zu zahlen | 186,00 EUR", "fällig am 01.02.2026"], soll: soll("2026-01-02", 18600, "versicherung") },
  { name: "steuer", schrift: "Times New Roman", groesse: 32, zeilen: ["#Hauptzollamt Musterstadt", "Bescheid über Kraftfahrzeugsteuer", "Bescheiddatum: 12.03.2026", "Erstzulassung: 04.05.1978", "Jahressteuer ab 01.04.2026", "Zu zahlen: | 191,00 €", "Fällig am 01.04.2026"], soll: soll("2026-03-12", 19100, "steuer") },
  { name: "pflege", zeilen: ["#Glanzhof Fahrzeugpflege", "Datum: 19.07.2026", "Handwäsche und Politur | 89,00", "Innenreinigung | 45,00", "Gesamt | 134,00 €"], soll: soll("2026-07-19", 13400, "pflege") },
  { name: "pflege-unscharf", stoerung: { unscharf: 1.4 }, zeilen: ["#Waschanlage Sonnenblick", "05.10.2026  11:08", "Autowäsche Komfort | 12,50", "Unterbodenwäsche | 3,00", "Summe | 15,50 EUR"], soll: soll("2026-10-05", 1550, "pflege") },
  { name: "tank-schlicht", schrift: "Consolas", breite: 600, zeilen: ["Station Musterweg", "Musterweg", "Datum 14.12.2026 09:31", "Super E5      42,17 l", "1,789 EUR/l", "SUMME EUR     75,44", "Vielen Dank"], soll: soll("2026-12-14", 7544, "tankung", 42.17) },
  { name: "tank-eng", schrift: "Verdana", zeilen: ["#Zapfpunkt Ahornhof", "07.07.2026  08:12 Uhr", "Diesel  38,45l  1,719 EUR/l", "Gesamt EUR | 66,10"], soll: soll("2026-07-07", 6610, "tankung", 38.45) },
  { name: "tank-spalten", schrift: "Tahoma", zeilen: ["#Hofgarage Tannfeld", "Datum: 18.09.2026", "Nr  Sorte      Menge    Preis", "2   Diesel     51,30    1,659", "Rechnungsbetrag | 85,11 EUR"], soll: soll("2026-09-18", 8511, "tankung", 51.3) },
  { name: "tank-beschriftet", schrift: "Georgia", zeilen: ["#Brennstoffhof Lerchental", "Datum 22.05.2026", "Sorte: Diesel", "Liter: 47,62", "EUR/Liter: 2,039", "Endbetrag EUR: 97,10"], soll: soll("2026-05-22", 9710, "tankung", 47.62) },
  // Ab hier muss etwas leer bleiben.
  { name: "leer-unscharf", stoerung: { unscharf: 9 }, zeilen: WERKSTATT, soll: soll(null, null, null) },
  { name: "leer-zwei-summen", zeilen: ["#Kfz-Werkstatt Hollerbach", "Rechnungsdatum: 31.02.2026", "Arbeitslohn | 80,00", "Gesamtbetrag | 95,20 EUR", "Gesamtbetrag | 59,20 EUR"], soll: soll(null, null, "werkstatt") },
  { name: "leer-ohne-summe", zeilen: ["#Gemischtwaren Kolbe", "Lieferschein", "Datum: 04.11.2027", "Dichtung | 4,20", "Schelle | 2,10"], soll: soll(null, null, null) },
  { name: "tank-blass", stoerung: { kontrast: 0.04, rauschen: 25 }, zeilen: TANKE("03.06.2026", "Diesel", "20,00", "1,700", "34,00"), soll: soll("2026-06-03", 3400, "tankung", 20) },
  { name: "leer-kontrast", stoerung: { kontrast: 0.03, rauschen: 150 }, zeilen: TANKE("03.06.2026", "Diesel", "20,00", "1,700", "34,00"), soll: soll(null, null, null) },
];

/** Zufällige Abwandlungen mit festem Startwert, zum Arbeiten an Aufbereitung und Regeln. */
function abwandlungen(startwert: number): Muster[] {
  const z = zufall(startwert);
  return Array.from({ length: 30 }, (_, i) => {
    const liter = z.ganz(1500, 7000) / 100;
    const preis = z.ganz(1599, 2099) / 1000;
    const summe = Math.round(liter * preis * 100);
    const tag = String(z.ganz(1, 28)).padStart(2, "0");
    const monat = String(z.ganz(1, 11)).padStart(2, "0");
    const kurz = z.n() < 0.3;
    const zeilen = TANKE(`${tag}.${monat}.${kurz ? "26" : "2026"}`, z.aus(["Super E5", "Super E10", "Diesel", "Super Plus"]), komma(liter), komma(preis, 3), komma(summe / 100));
    const tank = i < 20;
    return {
      name: `zufall-${tank ? "tank" : "werkstatt"}-${i}`,
      schrift: z.aus(["Arial", "Courier New", "Times New Roman"]),
      breite: 800,
      stoerung: fotofehler(z),
      zeilen: tank ? zeilen : WERKSTATT,
      soll: tank ? soll(`2026-${monat}-${tag}`, summe, "tankung", liter) : soll("2026-04-14", 34915, "werkstatt"),
    };
  });
}
ENTWICKLUNG.push(...abwandlungen(1234));
