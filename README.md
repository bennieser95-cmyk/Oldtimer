# Oldtimer Garage

App für iPhone und Android und eine Desktop-Webseite, mit denen Besitzer ihre Oldtimer verwalten.

## Ausprobieren

Zwei PowerShell-Fenster öffnen, in beiden zuerst:

```powershell
cd PFAD-ZUM-PROJEKT
```

**Fenster 1: Webseite, Schnittstelle und Datenbank** (muss auch für die App laufen)

```powershell
pnpm dev:web
```

Dann im Browser <http://localhost:3000> öffnen. Demo-Konto: `demo@example.org`, Passwort `oldtimer-demo`.

**Fenster 2: App**

```powershell
pnpm dev:app
```

- **iPhone:**
  1. „Expo Go“ aus dem App Store laden und auf <https://expo.dev/signup> ein kostenloses Konto anlegen.
  2. Einmalig am PC: `npx expo login` im Ordner `apps\mobile`. In Expo Go mit demselben Konto anmelden.
  3. iPhone und PC ins selbe Heimnetz, dann den QR-Code aus Fenster 2 mit der Kamera scannen.
  4. Fragt das iPhone nach dem „lokalen Netzwerk“: erlauben.
- **Im Browser am PC:** <http://localhost:8081>. Kamera, Mitteilungen und Teilen gibt es dort nicht.

Beenden: in beiden Fenstern Strg+C.

Sagt PowerShell, dass Skripte gesperrt sind, `pnpm.cmd` statt `pnpm` und `npx.cmd` statt `npx` schreiben.

## Schnellere, fertige Fassung der Webseite

```powershell
pnpm --filter web build
pnpm --filter web start
```

## Weitere Befehle

- `pnpm --filter web demo`: Demo-Konto auf den Anfang zurücksetzen
- `pnpm test`: alle Tests
- `pnpm typecheck`: Typen prüfen

„Passwort vergessen“ schreibt den Link vorerst in Fenster 1, weil noch kein Maildienst verbunden ist.

## Aufbau

- `apps/web`: Next.js, Webseite und Schnittstelle
- `apps/mobile`: Expo, App für iPhone und Android
- `packages/shared`: Datenfelder, Regeln, Berechnungen und Farben für beide
- `docs`: Plan, Design, offene Fragen, Bericht

## Lizenz

Alle Rechte vorbehalten, keine Open-Source-Software. Du willst den Code für ein eigenes Projekt kopieren und anpassen? Das geht, aber frag vorher:

1. [Anfrage auf GitHub stellen](https://github.com/bennieser95-cmyk/Oldtimer/issues/new?title=Anfrage:%20eigenes%20Projekt) und kurz schreiben, was du vorhast.
2. Auf das schriftliche Okay im Issue warten. Ohne Okay ist es nicht erlaubt.

Das Original in diesem Repository bleibt unverändert. Einzelheiten stehen in [LICENSE](LICENSE).
