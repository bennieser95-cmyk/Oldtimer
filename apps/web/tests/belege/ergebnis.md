# Messung der Belegerkennung

Erzeugt von `messen.ts` mit gesperrtem Netz. Alle Belege sind künstlich (siehe zeichnen.ts), echte Fotos wurden nicht gemessen.

## Alle Runden (zurückgehalten, richtig je Feld)

| Runde | Startwert | Belege | datum | betragCent | art | liter | falsche Werte |
|---|---|---|---|---|---|---|---|
| 1 | 777 | 44 | 100 % | 97,7 % | 90,9 % | 70,5 % | 0 |
| 2 (neue Tank-Layouts dazu) | 4242 | 56 | 98,2 % | 98,2 % | 100 % | 94,6 % | 2 (Liter) |
| 3 | 9001 | 56 | 100 % | 100 % | 98,2 % | 98,2 % | 0 |

Vor Runde 2 und 3 wurden die Regeln an den Entwicklungsbelegen geändert, ausgelöst durch die Fehler der Runde davor.
Die Layouts aus Runde 3 waren also bekannt, nur die Werte und Fotofehler neu. Die Quote ist darum eher zu günstig.

## Unabhängige Gegenprobe (browser.ts, je 60 Belege, von Chrome gesetzt, schräg, beschattet, unscharf)

| Messung | datum | betragCent | art | liter | falsche Werte |
|---|---|---|---|---|---|
| Stand nach Runde 3 | 90 % | 97 % | 92 % | 88 % | 1 (Datum) |
| Zuschnitt, dünne Schrift, Punkt statt Komma verbessert, dieselben Bilder | 100 % | 100 % | 100 % | 100 % | 0 |
| Dieselben Aufbauten, neue Bilder | 100 % | 100 % | 100 % | 100 % | 0 |
| **10 neue Aufbauten, erst nach der letzten Änderung geschrieben** | **100 %** | **98 %** | **100 %** | **100 %** | **0** |

Die letzte Zeile ist die aussagekräftigste. Von 60 Belegen darin sind 30 Tankbelege. Wiederholen: node tests/belege/browser.ts neu 11 6
Die Tabellen unten sind mit dem heutigen Stand der Erkennung gemessen.
„leer“ heißt: null, obwohl der Beleg den Wert zeigt. „richtig“ schließt gewolltes null ein.

## Entwicklung (51 Belege)

Falsche Werte: **0**. Dauer je Beleg: Median 1.2 s, höchstens 4.8 s (der erste enthält den Start des Workers).

| Feld | richtig | leer | FALSCH |
|---|---|---|---|
| datum | 51/51 | 0 | 0 |
| betragCent | 51/51 | 0 | 0 |
| art | 51/51 | 0 | 0 |
| liter | 51/51 | 0 | 0 |

| Beleg | datum | betragCent | art | liter | s |
|---|---|---|---|---|---|
| tank-gerade | richtig | richtig | richtig | richtig | 1.6 |
| tank-schraeg | richtig | richtig | richtig | richtig | 1.1 |
| tank-dunkel | richtig | richtig | richtig | richtig | 1.0 |
| werkstatt | richtig | richtig | richtig | richtig | 1.1 |
| werkstatt-knitter | richtig | richtig | richtig | richtig | 2.3 |
| werkstatt-rauschen | richtig | richtig | richtig | richtig | 1.2 |
| teile | richtig | richtig | richtig | richtig | 0.8 |
| teile-klein | richtig | richtig | richtig | richtig | 0.7 |
| versicherung | richtig | richtig | richtig | richtig | 1.0 |
| steuer | richtig | richtig | richtig | richtig | 0.8 |
| pflege | richtig | richtig | richtig | richtig | 0.7 |
| pflege-unscharf | richtig | richtig | richtig | richtig | 0.6 |
| tank-schlicht | richtig | richtig | richtig | richtig | 0.9 |
| tank-eng | richtig | richtig | richtig | richtig | 0.5 |
| tank-spalten | richtig | richtig | richtig | richtig | 0.5 |
| tank-beschriftet | richtig | richtig | richtig | richtig | 0.5 |
| leer-unscharf | richtig | richtig | richtig | richtig | 4.8 |
| leer-zwei-summen | richtig | richtig | richtig | richtig | 1.7 |
| leer-ohne-summe | richtig | richtig | richtig | richtig | 1.3 |
| tank-blass | richtig | richtig | richtig | richtig | 1.0 |
| leer-kontrast | richtig | richtig | richtig | richtig | 3.6 |
| zufall-tank-0 | richtig | richtig | richtig | richtig | 1.0 |
| zufall-tank-1 | richtig | richtig | richtig | richtig | 1.0 |
| zufall-tank-2 | richtig | richtig | richtig | richtig | 1.2 |
| zufall-tank-3 | richtig | richtig | richtig | richtig | 1.2 |
| zufall-tank-4 | richtig | richtig | richtig | richtig | 1.3 |
| zufall-tank-5 | richtig | richtig | richtig | richtig | 1.2 |
| zufall-tank-6 | richtig | richtig | richtig | richtig | 1.2 |
| zufall-tank-7 | richtig | richtig | richtig | richtig | 2.0 |
| zufall-tank-8 | richtig | richtig | richtig | richtig | 1.3 |
| zufall-tank-9 | richtig | richtig | richtig | richtig | 1.0 |
| zufall-tank-10 | richtig | richtig | richtig | richtig | 1.1 |
| zufall-tank-11 | richtig | richtig | richtig | richtig | 1.5 |
| zufall-tank-12 | richtig | richtig | richtig | richtig | 1.2 |
| zufall-tank-13 | richtig | richtig | richtig | richtig | 1.2 |
| zufall-tank-14 | richtig | richtig | richtig | richtig | 1.1 |
| zufall-tank-15 | richtig | richtig | richtig | richtig | 0.9 |
| zufall-tank-16 | richtig | richtig | richtig | richtig | 1.2 |
| zufall-tank-17 | richtig | richtig | richtig | richtig | 1.1 |
| zufall-tank-18 | richtig | richtig | richtig | richtig | 1.4 |
| zufall-tank-19 | richtig | richtig | richtig | richtig | 1.1 |
| zufall-werkstatt-20 | richtig | richtig | richtig | richtig | 1.4 |
| zufall-werkstatt-21 | richtig | richtig | richtig | richtig | 1.3 |
| zufall-werkstatt-22 | richtig | richtig | richtig | richtig | 1.3 |
| zufall-werkstatt-23 | richtig | richtig | richtig | richtig | 1.8 |
| zufall-werkstatt-24 | richtig | richtig | richtig | richtig | 1.3 |
| zufall-werkstatt-25 | richtig | richtig | richtig | richtig | 1.4 |
| zufall-werkstatt-26 | richtig | richtig | richtig | richtig | 1.4 |
| zufall-werkstatt-27 | richtig | richtig | richtig | richtig | 2.6 |
| zufall-werkstatt-28 | richtig | richtig | richtig | richtig | 1.5 |
| zufall-werkstatt-29 | richtig | richtig | richtig | richtig | 1.3 |

## Zurückgehalten (56 Belege)

Falsche Werte: **0**. Dauer je Beleg: Median 0.9 s, höchstens 4.6 s (der erste enthält den Start des Workers).

| Feld | richtig | leer | FALSCH |
|---|---|---|---|
| datum | 56/56 | 0 | 0 |
| betragCent | 56/56 | 0 | 0 |
| art | 55/56 | 1 | 0 |
| liter | 55/56 | 1 | 0 |

| Beleg | datum | betragCent | art | liter | s |
|---|---|---|---|---|---|
| z-tank-0 | richtig | richtig | richtig | richtig | 1.0 |
| z-tank-1 | richtig | richtig | richtig | richtig | 0.8 |
| z-tank-2 | richtig | richtig | richtig | richtig | 0.8 |
| z-tank-3 | richtig | richtig | richtig | richtig | 0.6 |
| z-tank-4 | richtig | richtig | richtig | richtig | 0.7 |
| z-tank-5 | richtig | richtig | richtig | richtig | 0.9 |
| z-tank-6 | richtig | richtig | richtig | richtig | 0.9 |
| z-tank-7 | richtig | richtig | richtig | richtig | 0.8 |
| z-tank-8 | richtig | richtig | richtig | richtig | 0.6 |
| z-tank-9 | richtig | richtig | richtig | richtig | 0.7 |
| z-tank-10 | richtig | richtig | richtig | richtig | 1.1 |
| z-tank-11 | richtig | richtig | richtig | richtig | 1.0 |
| z-tank-12 | richtig | richtig | richtig | richtig | 1.0 |
| z-tank-13 | richtig | richtig | richtig | richtig | 0.7 |
| z-tank-14 | richtig | richtig | richtig | richtig | 0.6 |
| z-tank-15 | richtig | richtig | richtig | richtig | 1.0 |
| z-tank-16 | richtig | richtig | richtig | richtig | 0.9 |
| z-tank-17 | richtig | richtig | richtig | richtig | 1.2 |
| z-tank-18 | richtig | richtig | richtig | richtig | 0.6 |
| z-tank-19 | richtig | richtig | richtig | richtig | 0.7 |
| z-tank-20 | richtig | richtig | leer | leer | 4.6 |
| z-tank-21 | richtig | richtig | richtig | richtig | 1.0 |
| z-tank-22 | richtig | richtig | richtig | richtig | 0.8 |
| z-tank-23 | richtig | richtig | richtig | richtig | 0.6 |
| z-tank-24 | richtig | richtig | richtig | richtig | 0.7 |
| z-werkstatt-0 | richtig | richtig | richtig | richtig | 1.3 |
| z-teile-0 | richtig | richtig | richtig | richtig | 1.0 |
| z-versicherung-0 | richtig | richtig | richtig | richtig | 0.7 |
| z-pflege-0 | richtig | richtig | richtig | richtig | 0.9 |
| z-werkstatt-1 | richtig | richtig | richtig | richtig | 1.0 |
| z-teile-1 | richtig | richtig | richtig | richtig | 0.9 |
| z-versicherung-1 | richtig | richtig | richtig | richtig | 0.9 |
| z-steuer-1 | richtig | richtig | richtig | richtig | 0.9 |
| z-werkstatt-2 | richtig | richtig | richtig | richtig | 1.0 |
| z-teile-2 | richtig | richtig | richtig | richtig | 0.9 |
| z-versicherung-2 | richtig | richtig | richtig | richtig | 0.9 |
| z-pflege-2 | richtig | richtig | richtig | richtig | 1.8 |
| z-werkstatt-3 | richtig | richtig | richtig | richtig | 1.0 |
| z-teile-3 | richtig | richtig | richtig | richtig | 2.8 |
| z-versicherung-3 | richtig | richtig | richtig | richtig | 1.0 |
| z-steuer-3 | richtig | richtig | richtig | richtig | 0.8 |
| z-ohne-summe | richtig | richtig | richtig | richtig | 1.3 |
| z-ohne-liter | richtig | richtig | richtig | richtig | 2.2 |
| z-unbekannt | richtig | richtig | richtig | richtig | 0.8 |
| z-neu-tank-0 | richtig | richtig | richtig | richtig | 0.7 |
| z-neu-tank-1 | richtig | richtig | richtig | richtig | 0.9 |
| z-neu-tank-2 | richtig | richtig | richtig | richtig | 0.9 |
| z-neu-tank-3 | richtig | richtig | richtig | richtig | 0.8 |
| z-neu-tank-4 | richtig | richtig | richtig | richtig | 0.8 |
| z-neu-tank-5 | richtig | richtig | richtig | richtig | 0.6 |
| z-neu-tank-6 | richtig | richtig | richtig | richtig | 0.8 |
| z-neu-tank-7 | richtig | richtig | richtig | richtig | 0.9 |
| z-neu-tank-8 | richtig | richtig | richtig | richtig | 0.7 |
| z-neu-tank-9 | richtig | richtig | richtig | richtig | 0.7 |
| z-neu-tank-10 | richtig | richtig | richtig | richtig | 0.7 |
| z-neu-tank-11 | richtig | richtig | richtig | richtig | 0.6 |
