# Was bis zur Veröffentlichung fehlt

Stand 29.12.2026. Grundlage sind der Code, `bericht.md` und `fragen.md`. Preise und Regeln der Anbieter sind an diesem Tag auf deren Seiten nachgelesen.
**B** = nur Benjamin kann das tun oder entscheiden. **C** = kann Claude umsetzen, sobald das Nötige feststeht.

## 1. Entscheidungen (Fragen 1 bis 5)

- [ ] **B** Name. „Oldtimer Garage“ gibt es [schon im deutschen App Store](https://apps.apple.com/de/app/oldtimer-garage/id6834482705), mit fast demselben Zweck. Vor der Wahl Marken und Domain prüfen.
- [ ] **B** Apple-Entwicklerkonto ([99 USD im Jahr](https://developer.apple.com/programs/whats-included/)) und Google-Play-Konto ([einmalig 25 USD](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en))
- [ ] **B** Anbieter für den Server und Domain
- [ ] **B** Maildienst
- [ ] **B** Preis

## 2. Ohne diese Punkte geht es nicht

**Server**

- [ ] **C** Server einrichten. Zu beachten: Uploads bis 20 MB, Zwischenspeicher und Belegerkennung laufen im selben Prozess. Darum passt ein dauerhaft laufender Server besser als einzelne Funktionen. [Vercel](https://vercel.com/docs/functions/limitations.md) nimmt zum Beispiel ohne Zusatzeinstellung nur 4,5 MB je Anfrage an. Der Speicherbedarf ist noch nicht gemessen.
- [ ] **C** Umgebungsvariablen setzen: `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`. `LOKALBETRIEB` und `KAUF_SIMULIERT` dürfen dort nicht gesetzt sein.
- [ ] **B/C** Sicherung. Supabase sichert erst [im Tarif Pro täglich](https://supabase.com/pricing), und [nur die Datenbank, nicht die hochgeladenen Dateien](https://supabase.com/docs/guides/platform/backups). Für Fotos und Dokumente braucht es eine eigene Lösung.
- [ ] **B/C** Testkonten aus der Datenbank löschen, vor allem solche mit simulierten Käufen.
- [ ] **C** Sicherheitsrunde (Frage 7): Sperre gegen viele Anmeldeversuche auf dem echten Server prüfen.

**E-Mail**

- [ ] **C** `apps/web/src/server/mail.ts` an den gewählten Dienst anschließen. Bis dahin kommt außerhalb des Lokalbetriebs bei „Passwort vergessen“ keine E-Mail an.
- [ ] **B/C** Absender-Domain beim Maildienst bestätigen (DNS-Einträge).
- [ ] **C** Entscheiden und einbauen: E-Mail-Adresse bei der Registrierung bestätigen. Jetzt kann jeder mit einer fremden Adresse ein Konto anlegen.

**Recht**

- [ ] **B** Platzhalter in [`recht/impressum.md`](recht/impressum.md) und [`recht/datenschutz.md`](recht/datenschutz.md) ausfüllen und beide rechtlich prüfen lassen.
- [ ] **C** Beide Seiten in Webseite und App einbauen, auch ohne Anmeldung erreichbar, und bei der Registrierung verlinken.
- [ ] **B** Verträge zur Auftragsverarbeitung mit allen Anbietern abschließen und ein Verzeichnis der Verarbeitungen anlegen.
- [ ] **C** Abgelaufene Sitzungen regelmäßig löschen. Sie enthalten die IP-Adresse und bleiben jetzt liegen, wenn ein Gerät nicht wiederkommt.
- [ ] **C** Nicht gelöschte Dateien nachträglich entfernen. Scheitert das Löschen bei Supabase, steht das jetzt nur im Protokoll.

**App**

- [ ] **C** In `apps/mobile/app.json` fehlen die Kennungen für die Stores (`ios.bundleIdentifier`, `android.package`). Sie lassen sich nach der Veröffentlichung nicht mehr ändern, darum erst nach der Namenswahl.
- [ ] **C** Einen Weg zum Bauen der Store-Fassungen einrichten, zum Beispiel Expo EAS (braucht ein Expo-Konto).
- [ ] **C** `EXPO_PUBLIC_API_URL` auf die echte Adresse setzen. Sonst sucht die App den Server auf Port 3000 eines lokalen Rechners.
- [ ] **B** App auf einem echten iPhone testen. Die Liste steht in `bericht.md` unter „Was noch niemand geprüft hat“. Android ist ganz ungeprüft.

## 3. Wenn die App Geld kostet

- [ ] **C** Echte Zahlung statt der Simulation. Für Käufe in der App sind in der Regel die Kaufsysteme von Apple und Google vorgesehen, Apple nimmt [15 bis 30 %](https://developer.apple.com/programs/whats-included/). Den genauen Weg vor dem Bau mit den [Regeln von Apple](https://developer.apple.com/app-store/review/guidelines/) abgleichen, auch für Käufe auf der Webseite.
- [ ] **C** Solange Käufe nicht gehen, den Hinweis „Käufe sind noch nicht möglich“ vor der Einreichung entfernen.
- [ ] **B** Nutzungsbedingungen, Widerrufsbelehrung, Kündigungsweg und die seit 19.6.2026 geltende [Widerrufsfunktion](https://telemetrydeck.com/blog/widerrufsbutton/) rechtlich klären, danach **C** einbauen.
- [ ] **B** Gewerbeanmeldung und Umsatzsteuer klären, zum Beispiel mit einer Steuerberatung.

## 4. Einreichen in den Stores

- [ ] **C** Name im Code austauschen: `packages/shared/src/texte.ts`, `apps/mobile/app.json`, feste Texte im Export und in den Tests.
- [ ] **B** Eigene Fotos für Store-Bilder. Die Demo-Fotos zeigen echte Kennzeichen und haben Lizenzauflagen (Frage 6).
- [ ] **C** Beschreibung, Bildschirmfotos und ein Testkonto für die Prüfer vorbereiten.
- [ ] **C** Angaben zum Datenschutz im Store. Nach heutigem Code: Name, E-Mail-Adresse, Nutzerkennung, Fotos, weitere eigene Inhalte und bei Bezahlung Käufe, jeweils mit dem Konto verknüpft, ohne Tracking.
- [ ] **B** Bei Apple den Händlerstatus angeben. Bei Händlern zeigt Apple in der EU [Anschrift, Telefonnummer und E-Mail-Adresse öffentlich](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/).
- [ ] **B** Neue private Google-Konten brauchen vorab einen [geschlossenen Test mit mindestens 12 Personen über 14 Tage](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en).

## Schon erledigt

- Konto in der App löschen, alle Daten herunterladen
- Texte für die Freigabe von Kamera und Fotos
- Keine Analysedienste, keine Werbung, Schriften liegen in der Webseite selbst
- Datentrennung zwischen Konten, laut Bericht durch Tests geprüft

## Sinnvolle Reihenfolge

1. Fragen 1 bis 5 beantworten und Konten anlegen (**B**)
2. Server, Domain und E-Mail verbinden (**C**, Zugänge von **B**)
3. Rechtstexte fertigstellen, prüfen lassen und einbauen
4. Test auf echten Geräten, zuerst über TestFlight
5. Zahlung einbauen, falls gewünscht
6. Einreichen
