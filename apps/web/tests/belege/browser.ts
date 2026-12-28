/**
 * Zweite, unabhängige Messung: Belege, die Chrome setzt und schräg, beschattet und unscharf „fotografiert“.
 *   node tests/belege/browser.ts [bekannt|neu] [Startwert] [Fassungen]
 * Jede Fassung bekommt ein neues Datum und neue Fotofehler.
 */
import { chromium } from "@playwright/test";
import { beenden, erkennen } from "../../src/server/beleg/erkennung.ts";

const FELDER = ["datum", "betragCent", "art", "liter"] as const;
type Soll = [string, number, string, number | null];
type Muster = [string, Soll, string];
const T = "tankung";
// Zeilen: # Überschrift, c: mittig, - Trennlinie, ! fett, | trennt links und rechts.
/** Aufbauten, an deren Fehlern die Aufbereitung verbessert wurde. */
const BEKANNT: Muster[] = [
["aral",["2026-11-03",8123,T,46.98],`#ARAL
c:Aral Tankstelle Peter Vogt
c:Hauptstr. 114
c:50321 Brühl
c:Tel. 02232/4711
-
Beleg-Nr. 2817/003/00001|03.11.2026 17:42
-
* Zapfpunkt 04|
Super E10|81,23 A
  46,98 l x 1,729 EUR/l|
-
!Gesamtbetrag EUR|81,23
-
Typ  Netto  MwSt  Brutto|
A 19%  68,26  12,97  81,23|
Kartenzahlung girocard|81,23
c:Vielen Dank und gute Fahrt!`],
["shell",["2026-10-18",9540,T,50.77],`#Shell
c:Shell Station Kassel
c:Holländische Str. 92
c:USt-IdNr. DE811111111
Säule 7|
V-Power Diesel|
50,77 Ltr|1,879 €/Ltr
|95,40 €
-
!SUMME|95,40 €
VISA|95,40 €
enthaltene MwSt 19%|15,23 €
Netto|80,17 €
18.10.26  08:13  Kasse 1  Bon 4471|`],
["jet",["2026-09-07",5511,T,33.42],`#JET
c:JET Tankstelle, Bremer Str. 5, Osnabrück
RECHNUNG|Nr 88213
Datum 07.09.2026|Zeit 19:05
-
Pos Artikel|EUR
1 Super 95|55,11
  Menge 33,42 l|
  Preis/l 1,649|
-
!Zu zahlen|55,11
Bar|60,00
Rückgeld|4,89
MwSt 19,00%|8,80`],
["esso",["2026-12-01",7260,T,40.11],`#Esso
c:Esso Station Meyer GmbH
c:01.12.2026 06:58
-
Diesel   SP 3|
40,11 L * 1,760|70,59
Kaffee gross 7%|2,01
-
!Total EUR|72,60
EC-Karte|72,60
MWST 19%|11,27
MWST 7%|0,13`],
["total",["2026-08-22",6603,T,38.86],`#TotalEnergies
c:Autohof Hermsdorf
22.08.2026|14:31:09
Bon|0912
-
SUPER E5|SAEULE 02
LITER|38,86
EUR/L|1,699
BETRAG|66,03
-
!SUMME EUR|66,03
MASTERCARD|66,03`],
["star",["2026-07-15",4288,T,26.32],`#star
c:ORLEN Deutschland GmbH
Quittung|15.07.2026 12:20
Super E10  26,32 l|
(1,629 EUR/l)|42,88 €
-
!Summe|42,88 €
gegeben Karte|42,88 €
19 % USt aus 42,88|6,85 €`],
["freie",["2026-06-30",10214,T,59.77],`#Freie Tankstelle Huber
c:84028 Landshut
Datum: 30.06.2026|Uhrzeit: 09:44
Kraftstoff:|Diesel
Menge:|59,77 Liter
Literpreis:|1,709 EUR
-
!Endbetrag:|102,14 EUR
Darin 19% MwSt:|16,31 EUR
c:Es bediente Sie: Frau Huber`],
["avia",["2026-05-11",3850,T,22.40],`#AVIA
c:AVIA Servicestation
11.05.2026 21:10|Bed. 3
*Super Plus|38,50
 22,40 l|1,719/l
-
!GESAMT|38,50
BAR|50,00
ZURÜCK|11,50`],
["agip",["2026-04-02",6987,T,39.50],`#eni
c:Eni Station Rosenheim
Beleg 55102|02.04.2026
Zapfsäule 5  Super E5|
39,50 Liter à 1,769 €|69,87 €
-
!Rechnungsbetrag|69,87 €
Nettobetrag|58,71 €
Umsatzsteuer 19%|11,16 €`],
["raiffeisen",["2026-03-19",11780,T,71.44],`#Raiffeisen Markt
c:Tankautomat 24 h
Kartennr.|****4410
Datum|19.03.2026
Produkt|Diesel
Abgabe|71,44 l
Einzelpreis|1,649 €/l
!Betrag|117,80 €
c:Beleg bitte aufbewahren`],
["hem",["2026-02-14",2995,T,17.94],`#HEM
14.02.2026  16:03|K2 B771
SUPER E10  P06|29,95 A
17,94 LITER   1,669 EUR/L|
!ZU ZAHLEN|EUR 29,95
A=19,00%  NETTO 25,17|MWST 4,78`],
["westfalen",["2026-01-28",8842,T,48.61],`#Westfalen
c:Tankstelle Münster-Süd
Rechnungsnr. 2026-01883|
Rechnungsdatum 28.01.2026|
Ultimate Diesel|48,61 l
Preis je Liter|1,819 EUR
!Gesamtsumme|88,42 EUR
inkl. 19% MwSt.|14,12 EUR`],
["werk1",["2026-11-19",48671,"werkstatt",null],`#Kfz-Meisterbetrieb Lang
Rechnung Nr. 2026-311|Datum: 19.11.2026
Kennzeichen K-AB 123H|
-
Ölwechsel mit Filter, Arbeitslohn|120,00
Motoröl 20W-50, 5 l|64,50
Ventile einstellen 2,5 AW|224,50
-
Nettobetrag|409,00
MwSt 19%|77,71
!Gesamtbetrag|486,71 €
c:Zahlbar bis 03.12.2026 ohne Abzug`],
["werk2",["2026-10-06",123165,"werkstatt",null],`#Oldtimer Werkstatt Sommer
Rechnungsdatum|06.10.2026
Leistungsdatum|01.10.2026
-
Reparatur Bremsanlage|
Arbeitszeit 8 Std x 95,00|760,00
Bremssattel links|275,00
-
Zwischensumme|1.035,00
Umsatzsteuer 19%|196,65
!Rechnungsbetrag|1.231,65 EUR`],
["teile1",["2026-09-23",8390,"teile",null],`#Classic Parts Autoteile
Rechnung 77120|23.09.2026
-
Art.-Nr. 911-201 Verteilerkappe|38,95
Art.-Nr. 911-305 Zündkabelsatz|39,00
Versandkosten|5,95
-
!Gesamtsumme|83,90 €
enthält 19% MwSt.|13,40 €`],
["teile2",["2026-08-04",1748,"teile",null],`#Autoteile Kramer
c:04.08.2026 10:17
Artikelnr 40012 Oelfilter|8,49
Artikelnr 51100 Dichtring|8,99
-
!Summe|17,48
Bar|20,00
Rückgeld|2,52`],
["vers",["2026-12-10",18940,"versicherung",null],`#Nordlicht Versicherung AG
Beitragsrechnung|10.12.2026
Oldtimer-Police 88-1204-7|
Versicherungszeitraum|01.01.2027 - 31.12.2027
Haftpflicht|112,30 €
Teilkasko|77,10 €
!Zu zahlen|189,40 €
fällig am 01.01.2027|`],
["steuer",["2026-11-25",19100,"steuer",null],`#Hauptzollamt Köln
Bescheid über Kraftfahrzeugsteuer|
Datum|25.11.2026
Kennzeichen|K-AB 123H
Steuer jährlich|191,00 EUR
!Zahlbetrag|191,00 EUR
fällig am 05.01.2027|`],
["wasch",["2026-10-31",1490,"pflege",null],`#Waschpark Süd
c:31.10.2026 11:26
Autowäsche Programm 3|14,90
-
!Summe EUR|14,90
MwSt 19%|2,38`],
["politur",["2026-07-09",35700,"pflege",null],`#Fahrzeugpflege Adam
Rechnung|09.07.2026
Aufbereitung innen und aussen|180,00
Politur und Versiegelung|120,00
Netto|300,00
MwSt 19%|57,00
!Gesamt|357,00 €`],
];

/** Erst nach der letzten Regeländerung geschrieben und nur gemessen. Danach wurde nichts mehr angepasst. */
const NEU: Muster[] = [
["n-bft",["2026-10-02",6418,T,37.12],`#bft Tankstelle Oker
c:Inh. S. Brandt
c:Harzburger Str. 41, 38642 Goslar
Bon-Nr: 004417|Kasse: 01
Datum: 02.10.2026|Zeit: 15:27
-
Säule 06 Super|
37,12 l  zu  1,729 €/l|
|EUR 64,18
-
!Summe EUR|64,18
Karte EUR|64,18
Nr. MWST%  MWST  Netto|
1  19,00  10,25  53,93|`],
["n-omv",["2026-06-12",9001,T,52.36],`#OMV
c:OMV Station Passau
12.06.2026|18:44:10
Terminal 23|Beleg 1188
MaxxMotion Diesel|
Menge|52,36 l
Preis|1,719 €/l
!Gesamt EUR|90,01
girocard kontaktlos|90,01
Autorisierung|882014`],
["n-q1",["2026-09-27",4744,T,28.60],`#Q1 Tankstelle
c:Osnabrück, Pagenstecherstr. 60
*** KUNDENBELEG ***|
27.09.2026 07:52|#99120
Zapfpunkt 2|SUPER E10
28,60 Liter|x 1,659
!SUMME|47,44 €
davon MwSt. 19%|7,57 €
Netto-Entgelt|39,87 €`],
["n-classic",["2026-05-05",7893,T,44.62],`#CLASSIC Tankstelle
RECHNUNG|05.05.2026
Fahrzeug|KA-OL 71H
Artikel  Menge  E-Preis|Betrag
Super Plus  44,62 l  1,769|78,93
-
!Endbetrag|78,93 €
Zahlart|EC
19% MwSt enthalten|12,60 €`],
["n-supermarkt",["2026-08-19",5264,T,33.13],`#SB-Tankcenter
c:am Einkaufspark Nord
c:Quittung
Pumpe: 11|19.08.2026
Sorte: Super E10|20:06 Uhr
Volumen: 33,13 l|
EUR/Liter: 1,589|
!Zahlbetrag: 52,64 EUR|
c:Bitte sorgfältig aufbewahren`],
["n-werk",["2026-07-22",89250,"werkstatt",null],`#Boxenstopp Classic GmbH
Rechnung R-2026-0771|Köln, 22.07.2026
Fahrzeug: Mercedes 280 SL|km-Stand 88.410
-
1 Inspektion nach Vorgabe|310,00
2 Vergaser überholen, 4,0 Std|380,00
3 Kleinmaterial|60,00
Summe netto|750,00
zzgl. 19% USt.|142,50
!Gesamtbetrag brutto|892,50
c:Zahlung innerhalb 14 Tagen`],
["n-teile",["2026-04-17",21675,"teile",null],`#Ersatzteile Wagner KG
Rechnungs-Nr.|W-5512
Rechnungsdatum|17.04.2026
Lieferdatum|15.04.2026
2 x Stossdämpfer hinten|178,00
1 x Radlagersatz|32,80
Versandkosten|5,95
!Rechnungsbetrag|216,75 €
Im Betrag enthaltene MwSt.|34,61 €`],
["n-vers",["2026-03-04",23560,"versicherung",null],`#Alte Eiche Versicherungen
c:Ihre Kfz-Versicherung
Belegdatum|04.03.2026
Vertragsnummer|OL 7712 881
Beitrag Vollkasko|235,60 EUR
!Gesamtbeitrag|235,60 EUR
Abbuchung zum|01.04.2026`],
["n-pflege",["2026-06-03",2350,"pflege",null],`#Mr. Glanz
c:Waschanlage und Fahrzeugpflege
03.06.2026  13:15|Bon 712
Wagenwäsche Premium|18,50
Innenreinigung|5,00
!Total|23,50 €
Bar|25,00 €
Zurück|1,50 €`],
["n-steuer",["2026-02-09",19173,"steuer",null],`#Hauptzollamt Dresden
c:Kraftfahrzeugsteuerbescheid
Bescheiddatum|09.02.2026
Amtl. Kennzeichen|DD-MG 74H
Jahressteuer|191,73 €
!Zu zahlen|191,73 €
Fällig zum|11.03.2026`],
];

const zufall = (s: number) => () => (s = (s * 48271) % 2147483647) / 2147483647;
const FONTS = ["Courier New", "Consolas", "Arial", "Lucida Console", "Verdana", "Segoe UI", "Times New Roman"];
function html(text: string, n: number) {const r=zufall(n*7919+13),f=FONTS[n%FONTS.length],w=(a: number,b: number)=>a+(b-a)*r();
 const z=text.split("\n").map(l=>l==="-"?"<hr>":l[0]==="#"?`<h1>${l.slice(1)}</h1>`:l.startsWith("c:")?`<p class=c>${l.slice(2)}</p>`:(()=>{const g=l[0]==="!";const[a,b]=(g?l.slice(1):l).split("|");return `<p class="z${g?" g":""}"><span>${a.replace(/ /g,"&nbsp;")}</span><span>${b??""}</span></p>`})()).join("");
 const hart=n%2; // jeder zweite schlechter
 return `<meta charset=utf8><style>body{margin:0;width:1200px;height:1600px;overflow:hidden;background:${["#5b4636","#39424a","#8a7355","#23282b"][n%4]};perspective:2600px;display:grid;place-items:center}
 .b{width:760px;padding:46px 40px;background:${["#fbfaf5","#f1eee4","#f7f7f7","#ece8dc"][n%4]};color:${hart?"#4a4a4d":"#1c1c1e"};font:${f==="Verdana"?25:28}px/1.5 "${f}";transform:rotateX(${w(-9,9)}deg) rotateY(${w(-9,9)}deg) rotate(${w(-3,3)}deg);filter:blur(${hart?w(.5,1.1):.3}px)}
 h1{text-align:center;font-size:44px;margin:0 0 12px}p{margin:0}.c{text-align:center}.z{display:flex;justify-content:space-between}.g{font-weight:bold;font-size:1.25em}hr{border:0;border-top:3px dashed #777}
 .s{position:fixed;inset:0;background:linear-gradient(${w(0,360)}deg,rgba(0,0,0,${hart?.45:.25}),transparent 65%)}</style><div class=b>${z}</div><div class=s></div>`;}

const [gruppe = "neu", start = "1", fassungen = "3"] = process.argv.slice(2);
const muster = gruppe === "bekannt" ? BEKANNT : NEU;
const r = zufall(+start * 7717 + 5), zwei = (n: number) => String(n).padStart(2, "0");
const richtig = { datum: 0, betragCent: 0, art: 0, liter: 0 }, falsch: string[] = [], leer: string[] = [];
const browser = await chromium.launch({ channel: "chrome" });
const seite = await browser.newPage({ viewport: { width: 1200, height: 1600 } });
for (let v = +start; v < +start + +fassungen; v++)
  for (const [i, [name, werte, text]] of muster.entries()) {
    const [j, m, d] = werte[0].split("-"), M = zwei(1 + Math.floor(r() * 11)), D = zwei(1 + Math.floor(r() * 28));
    await seite.setContent(html(text.replaceAll(`${d}.${m}.${j}`, `${D}.${M}.${j}`).replaceAll(`${d}.${m}.${j.slice(2)} `, `${D}.${M}.${j.slice(2)} `), v * 100 + i));
    const ist = await erkennen(await seite.screenshot({ type: "jpeg", quality: 72 }));
    const soll = [`${j}-${M}-${D}`, ...werte.slice(1)];
    FELDER.forEach((f, k) => {
      if (ist[f] === soll[k]) richtig[f]++;
      else (ist[f] === null ? leer : falsch).push(`${name}-${v}.${f}: ${ist[f]} statt ${soll[k]}`);
    });
  }
console.log(muster.length * +fassungen, "Belege, richtig:", richtig, "\nFALSCH", falsch, "\nLEER", leer);
await browser.close();
await beenden();
