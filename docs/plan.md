# Oldtimer Garage: iPhone-/Android-App und Desktop-Webseite

**Ziel:** Morgen früh kannst du beides mit einem Demo-Konto ausprobieren: die App auf deinem iPhone, die Webseite auf `localhost:3000`. Beide zeigen dieselben Daten.

## Technik
- **App:** Expo (React Native) mit SDK 58. Läuft über „Expo Go“ ohne Mac auf deinem iPhone; mit Flutter ginge das von Windows aus nicht.
- **Desktop und Backend:** Next.js mit Login und einer Schnittstelle, die auch die App nutzt. Anmeldung mit E-Mail und Passwort über Better Auth.
- **Daten:** echtes Postgres lokal, ohne Docker. Später wird nur die Datenbank-Adresse getauscht. Bilder und Dokumente liegen vorerst im Projektordner, nur für den Besitzer abrufbar.
- **Gemeinsamer Teil:** Datenfelder, Prüfregeln, Berechnungen und Farben stehen einmal im Projekt und gelten für App und Webseite.

## Funktionen in Version 1
- **Start:** Begrüßung, großes Fahrzeugbild, Balkenanzeige für den Tank, Karten für Zustand und nächsten Termin (Aufbau wie `Konzept.jpg`).
- **Garage:** Fahrzeuge mit mehreren Bildern anlegen, ändern, löschen, suchen, nach Marke oder Kennzeichen sortieren.
- **Fahrzeug:** Datenblatt wie im Screenshot, dazu Saison und Kennzeichen.
- **Technik:** Reifendruck Soll/Ist und Reifenalter, Tank, Motor (Alter, Laufleistung, Ölwechsel). Eine Ampel zeigt „in Ordnung“, „bald fällig“ oder „fällig“.
- **Einträge:** Aufgaben („Was muss gemacht werden“), Tankprotokoll mit Verbrauch, Dokumente, Termine.
- **Extras:** Erinnerungen als Mitteilung am Handy, Kostenübersicht, Fahrzeugmappe als PDF.
- **Konto:** Registrieren, Hell/Dunkel, Konto löschen (verlangt Apple). „Passwort vergessen“ zeigt den Link lokal nur im Protokoll, bis ein Mailversand verbunden ist.

## Design
- Hellgraue Flächen, weiße runde Karten, schwarze Navigationsleiste, Hellgrün als Akzent; dazu ein passender Dunkelmodus. Farbwerte messe ich aus `farbschema.jpg`.
- Jeder Design-Agent muss `/taste:design-taste-frontend` und das 21st-MCP nutzen. Bei Widersprüchen gelten deine Bilder. 21st liefert Web-Vorlagen, für die App dienen sie nur als Anregung.

## Ablauf und Agenten (höchstens 3 gleichzeitig, wegen 16 GB RAM)
1. **Ich:** Projektgerüst, Datenmodell und Schnittstelle festlegen, lokales Git anlegen.
2. **2 × Opus:** Backend mit Login und Datentrennung; Designsystem mit gemeinsamen Bausteinen.
3. **Durchstich:** Login, Garage und Datenblatt laufen zuerst auf App und Webseite. So gibt es auch bei einem Limit etwas Benutzbares.
4. **5 × Sonnet:** 2 für App-Bereiche, 2 für Desktop-Bereiche, 1 für PDF, Erinnerungen und Demo-Daten. Jeder ändert nur eigene Dateien, ich führe zusammen und committe.
5. **1 × Opus:** unabhängige Prüfung von Sicherheit, Fehlern und Design. Danach beheben wir die Befunde.

## Wann es fertig ist
- Alle Abläufe sind auf der Webseite und in der App-Fassung im Browser durchgeklickt, mit Bildschirmfotos in Hell und Dunkel.
- Tests sind grün: Berechnungen, Ampel und dass niemand fremde Fahrzeuge sieht. Seitenwechsel sind an der fertigen Fassung gemessen und liegen im Millisekundenbereich.
- Die iOS- und Android-Pakete lassen sich erzeugen. **Auf einem echten iPhone kann ich nicht testen**, das ist dein erster Schritt am Morgen.
- Bericht in `docs/bericht.md` und als Kurzfassung im Chat, Projektseite im Secondbrain. Meine grobe Schätzung: 2 bis 4 Stunden, falls kein Limit bremst.

## Das brauche ich von dir
- **Vor dem Schlafen:** Laptop ans Netzteil und Deckel offen lassen; im Akkubetrieb schläft er nach 10 Minuten ein.
- **Am Morgen:** „Expo Go“ laden, kostenloses Expo-Konto anlegen und am PC (`npx expo login`) sowie in der App damit anmelden. PC und iPhone ins selbe WLAN; fragt die Windows-Firewall nach Node.js, private Netzwerke erlauben.

## Nicht in Version 1
- Fahrzeuge teilen, Anmeldung mit Apple/Google, Eingaben ohne Internet, Bezahlung, Store-Veröffentlichung.
- Ich lade nichts zu GitHub hoch, veröffentliche nichts und kaufe nichts. Sprache ist Deutsch, der Name bleibt an einer Stelle änderbar.
