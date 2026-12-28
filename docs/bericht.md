# Bericht: Nacht zum 28.12.2026

**Ergebnis:** Webseite und App sind gebaut und laufen lokal mit denselben Daten. Auf einem echten iPhone hat sie noch niemand gestartet, das ist dein erster Schritt.

Die offenen Fragen stehen in [`fragen.md`](fragen.md), die wichtigsten fünf ganz oben.

## Ausprobieren

Die genauen Schritte stehen in der [`README.md`](../README.md).

- **Webseite:** <http://localhost:3000>, Demo-Konto `demo@example.org`, Passwort `oldtimer-demo`
- **App auf dem iPhone:** Expo Go laden, kostenloses Expo-Konto anlegen, am PC und in Expo Go damit anmelden, QR-Code scannen

## Was fertig ist (jeweils auf Webseite und App)

- **Konto:** registrieren, anmelden, Passwort ändern, Konto löschen, hell und dunkel
- **Start und Garage:** Begrüßung, Tankbalken, Zustand, nächste Termine, Suche und Sortierung
- **Fahrzeug:** Datenblatt, mehrere Bilder mit Titelbild, Reifen, Tank, Motor und Öl mit Ampel
- **Einträge:** Aufgaben, Tankprotokoll mit Verbrauch, Dokumente, Termine, Kosten
- **Fahrzeugmappe** als PDF
- **Erinnerungen** als Mitteilung, nur in der App

## Was geprüft ist

- 84 automatische Tests sind grün, darunter die Datentrennung zwischen zwei Konten für alle Schnittstellen.
- Ganzer Ablauf im Browser: am Desktop angelegt, in der App gesehen und getankt, am Desktop wieder sichtbar.
- Seitenwechsel auf der fertigen Webseite: 28 bis 148 ms.
- Die Pakete für iOS und Android lassen sich vollständig erzeugen.
- Anmeldung und Datei-Upload der App habe ich mit dem echten Programmcode der Bibliotheken nachgestellt, die Anmeldung auch über die WLAN-Adresse.
- Ein unabhängiger Prüfer kam an keine fremden Daten. Er fand 1 schweren, 4 mittlere und 12 kleine Fehler. 16 davon sind behoben. Der letzte, die Sperre gegen viele Anmeldeversuche, hängt vom späteren Anbieter ab (Frage 7).

## Was noch niemand geprüft hat

Das geht nur auf einem echten Gerät. Bitte am iPhone einmal ausprobieren:

1. „Druck gemessen“ öffnen: Bleiben Felder und Speichern über der Tastatur sichtbar?
2. Foto mit der Kamera und aus der Galerie hochladen
3. Termin mit Erinnerung anlegen: Fragt die App nach der Erlaubnis?
4. Fahrzeugmappe öffnen und teilen
5. Ein Formular mit Eingaben nach unten wischen: Kommt die Rückfrage?

Ebenfalls ungeprüft: Android-Geräte, Safari und Firefox, Vorleseprogramme.

## Entscheidungen, die du kennen solltest

- **Expo statt Flutter:** Nur so läuft die App ohne Mac auf deinem iPhone.
- **Navigation:** Seitenleiste nach deiner Nachricht verworfen, am Desktop jetzt oben, am Handy unten.
- **Demo-Bilder** sind freie Fotos von Wikimedia mit echten Kennzeichen, nur für lokal gedacht.

## Was bis zur Veröffentlichung fehlt

- Datenbank, Bildspeicher und Maildienst verbinden; bis dahin steht der Link für „Passwort vergessen“ nur im Fenster der Webseite
- Konten bei Apple und Google, Name, Domain
- Impressum und Datenschutzerklärung

Alles liegt nur auf deinem Rechner, in einem lokalen Git. Nichts wurde hochgeladen, gekauft oder veröffentlicht.

## Wer was gemacht hat

- **Hauptagent (Opus):** Gerüst, gemeinsamer Datenteil, neue Navigation, Web-Korrekturen, Zusammenführen
- **3 Opus-Agenten:** Backend, Designsystem, unabhängige Prüfung
- **5 Sonnet-Agenten:** PDF-Mappe, zweimal App, zweimal Webseite
- Die Design-Agenten haben den Taste-Skill und 21st benutzt. Die 21st-Prüfung lief meist nur über Auszüge der Dateien.

---

# Nachtrag 28.12.2026: Export, Belege, Stufen

## Was dazugekommen ist (Webseite und App)

- **Export:** Unter „Konto“ alle Daten als ZIP: 9 Tabellen als CSV, alle Fotos und Dokumente, je Fahrzeug die Mappe als PDF. Geht in jeder Stufe, auch nach Ablauf.
- **Beleg scannen:** Foto machen oder wählen, die Werte werden vorgefüllt, du prüfst und speicherst. Der Beleg liegt danach bei den Dokumenten. Die Erkennung läuft nur auf dem eigenen Server. Am Computer erklärt ein Dialog den Weg über das Handy, mit QR-Code.
- **Stufen:** Kostenlos (1 Fahrzeug), 29 € im Jahr mit 7 Tagen Test, einmal 79 €. Preise und Grenzen stehen in `packages/shared/src/stufen.ts`, geprüft wird auf dem Server. Käufe sind nur nachgestellt und so gekennzeichnet.

## Trefferquote der Belegerkennung

Alle Belege sind selbst erzeugt. Falsche Werte: 0. Was nicht sicher lesbar ist, bleibt leer.

| Messung | Datum | Betrag | Art | Liter |
|---|---|---|---|---|
| 60 Belege mit neuen Aufbauten, schräg und unscharf | 100 % | 98 % | 100 % | 100 % |
| 56 zurückgehaltene Belege | 100 % | 100 % | 98 % | 98 % |

Bei Liter zählt auch als richtig, wenn ein Beleg ohne Liter leer bleibt. In der ersten Messung sind 30 der 60 Belege Tankbelege, dort stimmten alle 30.
Alle Messrunden, auch die schlechteren davor: `apps/web/tests/belege/ergebnis.md`.

## Was geprüft ist

- 140 automatische Tests, Typprüfung, Web-Build und App-Export für iOS und Android ohne Fehler.
- Der ganze Ablauf auf der fertig gebauten Webseite über den Tunnel: scannen, prüfen, speichern, exportieren, Sperre, Test starten.
- Neue Ansichten hell und dunkel, schmal und breit im Browser.

## Was noch niemand geprüft hat

- **Fotos echter Belege.** Die Quote gilt nur für künstliche (Frage 36).
- Kamera, Bildformat HEIC, Teilen der ZIP-Datei und Datumsrad auf einem echten iPhone, Android gar nicht.
- Export mit sehr vielen Fotos, Öffnen der Tabellen in Excel.
- Belegerkennung bei vielen Nutzern zugleich: Sie liest einen Beleg nach dem anderen.

## Supabase und Cache (ebenfalls 28.12.2026)

- **Datenbank** liegt bei Supabase (Region Irland). Zeilenschutz ist an, öffentliche Rollen dürfen nichts lesen.
- **Fotos, Belege und Dokumente** liegen bei Supabase Storage in einem privaten Behälter. Zugriff nur über unseren Server und nur für den Besitzer. Geprüft: fremdes Konto 404, ohne Anmeldung 401, direkt bei Supabase ohne Schlüssel abgewiesen. **Gelesen** werden Belege weiter nur auf dem eigenen Server, gespeichert werden sie bei Supabase (so von Benjamin gewünscht).
- **Cache** im Arbeitsspeicher des Webservers für Anmeldung, Daten und Fahrzeugfotos. Aufrufe direkt am Server: vorher rund 100 ms, jetzt 5 bis 10 ms, der erste nach einer Änderung etwa 45 ms. Jede Änderung leert ihn sofort. Belege werden nicht zwischengespeichert.
- **Grenze:** Der Cache gilt je Server. Laufen zwei Server auf derselben Datenbank, sieht der andere Änderungen bis zu 60 Sekunden später. Der Entwicklungsserver (Port 3000) benutzt deshalb keinen Cache.
- **Ansichten:** Alle neuen Ansichten der Webseite auf dem fertigen Stand bei 1440 und 390 px, hell und dunkel, angesehen. Alle neuen Ansichten der App bei 390 und 820 px in der Browserfassung; bei drei App-Aufnahmen stimmte das Farbschema nicht, diese Ansichten sind hell nur in der anderen Breite gesehen.
- **Noch offen:** Sicherung der Dateien (Supabase sichert im kostenlosen Tarif nichts).
