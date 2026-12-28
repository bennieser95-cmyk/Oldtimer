# Oldtimer Garage – Regeln für alle Agenten

Auftrag und Umfang: `docs/plan.md`. Design: `docs/design.md`. Referenzbilder: `ui ref/`.

## Aufbau
- `packages/shared`: Vertrag für alles: zod-Schemas, Typen, Texte, Berechnungen, Ampel, Farben, API-Client, React-Query-Hooks (`@oldtimer/shared/hooks`). Nichts davon in den Apps nachbauen. Änderungen nur durch den Hauptagenten; Bedarf im Abschlussbericht nennen.
- `apps/web`: Next.js 16 (Desktop-Webseite und API unter `/api`). Vor dem Schreiben `apps/web/AGENTS.md` lesen.
- `apps/mobile`: Expo SDK 58, Expo Router, muss in Expo Go auf einem echten iPhone laufen. Vor dem Schreiben `apps/mobile/AGENTS.md` lesen.

## Regeln
- Oberfläche und Kommentare auf Deutsch, mit echten Umlauten. Einfache, kurze Sätze. Bezeichner im Code wie in `packages/shared` (deutsch, ASCII).
- Nur Dateien ändern, die dir zugeteilt sind. Nie `git` schreibend benutzen, der Hauptagent committet. Keine Pakete installieren ohne Not, sonst im Bericht nennen.
- Nicht raten. Was fachlich oder gestalterisch unklar ist, mit vorläufiger Lösung in `docs/fragen.md` eintragen (Format steht dort).
- Kleinste vollständige Lösung. Keine Platzhalter, keine toten Knöpfe, keine erfundenen Zahlen in der Oberfläche.
- Jede Ansicht hat Lade-, Leer- und Fehlerzustand. Alles reagiert im Millisekundenbereich, nur echte Wartezeit bekommt eine Ladeanzeige.
- Löschen immer mit Rückfrage. Formulare behalten bei Fehlern die Eingaben und zeigen die Meldung am Feld (`ApiFehler.felder`).
- Barrierefrei: Beschriftungen, Tastatur (Web), Kontrast mindestens 4,5:1, Tippflächen mindestens 44 pt.
- Hell und dunkel immer beide prüfen.
- Nur Programme beenden, die du selbst gestartet hast. Der Rechner hat 4 Kerne und 16 GB RAM: keine unnötigen Server, eigene nach Gebrauch beenden.
- Nichts veröffentlichen, nichts hochladen, keine Konten anlegen.
- „Fertig“ heißt: `typecheck` grün und selbst im Browser gesehen. Ungeprüftes klar so nennen.

## Starten
- `pnpm dev:web` startet Datenbank und Webseite auf Port 3000 (Adresse der Datenbank: Port 54329).
- `pnpm dev:app` startet Expo auf Port 8081; Browserfassung unter `http://localhost:8081`.
- Demo-Konto: `demo@example.org` / `oldtimer-demo`.

## Design-Agenten (Pflicht)
1. Skill `taste:design-taste-frontend` laden, bevor eine Zeile Oberfläche entsteht.
2. 21st-MCP nutzen: `find` vor jedem Bildschirm (für die App als Anregung für den Aufbau), `check` nach dem Schreiben. Kein 21st AI (kostet Guthaben), nichts dort veröffentlichen.
3. Bei Widerspruch gelten Benjamins Referenzbilder, dann `docs/design.md`, dann der Skill.
