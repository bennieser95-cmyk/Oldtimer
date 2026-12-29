# Offene Fragen an Benjamin

Alles, was ich in der Nacht nicht sicher entscheiden konnte. Zu jeder Frage steht, was gerade eingebaut ist
und wie aufwendig eine Änderung wäre. Antworten reicht so: „1: …, 5: ja, 12: lieber anders“.

Agenten: Neue Fragen unten anhängen, nie still raten.

## Zuerst: ohne diese Antworten geht es nicht weiter

1. **Wie soll die App heißen?**
   Jetzt: „Oldtimer Garage“ als Platzhalter. Aufwand: klein.
2. **Hast du ein Apple-Entwicklerkonto und ein Google-Play-Konto?**
   Ohne beide kommt die App nicht in die Stores, beide kosten Geld. Jetzt: nichts angelegt.
3. **Wo sollen Webseite, Datenbank und Bilder später liegen, und welche Domain soll es sein?**
   Jetzt: alles auf deinem Rechner, austauschbar gebaut.
4. **Welcher Dienst soll E-Mails verschicken, zum Beispiel für „Passwort vergessen“?**
   Jetzt: Der Link steht nur im Fenster der Webseite. Aufwand: klein, braucht ein Konto von dir.
5. **Soll die App kostenlos sein oder etwas kosten?**
   Jetzt: keine Bezahlung. Aufwand für ein Abo im Store: mittel bis groß.

## Vor der Veröffentlichung

6. **Hast du eigene Fotos für die Demo-Fahrzeuge?**
   Jetzt: freie Bilder von Wikimedia, darauf sind echte Kennzeichen zu sehen. Vor einer Veröffentlichung ersetzen oder unkenntlich machen. Aufwand: klein.
7. **Darf ich eine kurze Sicherheitsrunde einplanen, sobald der Anbieter feststeht?**
   Die Sperre gegen viele Anmeldeversuche erkennt Besucher an der Internetadresse. Die lässt sich je nach Anbieter vortäuschen. Aufwand: klein.

## Technik der Fahrzeuge

8. **Ab wann soll die Ampel warnen?** Das sind meine Annahmen, kein geprüftes Fachwissen:
   - Reifendruck: gelb ab 0,2 bar Abweichung vom Sollwert, rot ab 0,5 bar
   - Reifenalter: gelb ab 6 Jahren, rot ab 10 Jahren
   - Ölwechsel: gelb ab 1.000 km oder 30 Tage vorher, rot danach
   - Hauptuntersuchung: gelb ab 60 Tage vorher, rot danach

   Aufwand: sehr klein, alles steht an einer Stelle.
9. **Reicht der Reifendruck je Achse (vorne/hinten) wie in deinem Screenshot, oder jeder Reifen einzeln?**
   Jetzt: je Achse. Aufwand: klein bis mittel.
10. **„Ölwechsel erledigt“: Reichen das heutige Datum und der aktuelle km-Stand?**
    Jetzt: ja, mit Rückfrage. Andere Werte gehen über den Stift. Aufwand: klein.
11. **Soll „Ölwechsel erledigt“ auch einen Posten bei den Kosten anlegen?**
    Jetzt: nein. Aufwand: klein.
12. **Soll ein korrigierter Tippfehler beim Tanken den km-Stand des Autos wieder senken?**
    Jetzt: Der Stand steigt automatisch, sinkt aber nur von Hand im Datenblatt. Aufwand: klein.

## Erinnerungen und Konto

13. **Mitteilung um 9 Uhr morgens, so viele Tage vorher wie am Termin eingestellt: Passt das?**
    Aufwand: sehr klein.
14. **Soll das Handy von selbst um Erlaubnis bitten, wenn du Erinnerungen am Desktop einstellst?**
    Jetzt: Es fragt erst, wenn du am Handy einen Termin mit Erinnerung speicherst. Vorher kommt keine Mitteilung. Aufwand: klein.
15. **Wie lange soll man angemeldet bleiben?**
    Jetzt: 7 Tage ohne Benutzung. Für eine Handy-App wären 60 Tage angenehmer. Aufwand: sehr klein.

## Design

16. **Gefällt dir das Zeichen (Oldtimer von der Seite auf Grün)?**
    Jetzt: selbst gezeichnet, auch als App-Symbol. Aufwand: klein.
17. **Soll das Auto auf dem Startbildschirm freigestellt sein wie das Motorrad im Konzept?**
    Jetzt: normales Foto im runden Rahmen. Aufwand: groß, braucht einen Dienst, der meist Geld kostet.
18. **Soll in der App Text unter den Symbolen der Leiste stehen?**
    Jetzt: nur Symbole wie in `farbschema.jpg`. Aufwand: klein.
19. **Was gehört in die zwei kleinen Karten auf dem Start?**
    Jetzt: Webseite Kilometer und Verbrauch, App Kilometer und Technik-Ampel. Aufwand: klein.
20. **Reicht Hell/Dunkel unter „Konto“?**
    Jetzt: ja, damit die Leiste oben schlank bleibt. Aufwand: sehr klein.

## Bilder und Dokumente

21. **Reicht beim Anlegen am Handy ein Foto?**
    Jetzt: ja, weitere danach unter „Bilder“. Aufwand: klein.
22. **Müssen iPhone-Fotos (HEIC) auch am Rechner hochgeladen werden können?**
    Jetzt: nein, dort kommt eine klare Meldung. Vom Handy aus wandelt die App sie um. Aufwand: mittel.
23. **Reicht es, Fotos am Rechner in der Großansicht umzusortieren?**
    Jetzt: ja, ohne Ziehen. Aufwand: klein bis mittel.
24. **Dokumente am Rechner: ansehen oder herunterladen?**
    Jetzt: Ansicht in neuem Tab. Aufwand: klein.
25. **Dokumente in der App: direkt anzeigen?**
    Jetzt: Es öffnet sich das Teilen-Fenster des iPhones. Aufwand: klein bis mittel.

## Fahrzeugmappe und Kosten

26. **Was soll in der Mappe stehen, wenn du sie einem Käufer gibst?**
    Jetzt: alles, auch Fahrgestellnummer, Kosten und Notizen. Aufwand: klein bis mittel.
27. **Sollen Rechnungen und Gutachten selbst mit ins PDF?**
    Jetzt: nur eine Liste. Aufwand: mittel.
28. **Welches Jahr soll bei den Kosten zuerst erscheinen?**
    Jetzt: das laufende, sonst das jüngste mit Einträgen. Aufwand: sehr klein.
29. **Sind die Monatsbeträge in der App hochkant und auf ganze Euro gerundet in Ordnung?**
    Jetzt: ja, die Summen zeigen Cent. Aufwand: klein.

## Stufen, Export und Belege

30. **Passt der Einmalkauf für 79 €?**
    Jetzt: 79 €, ein Platzhalter. In der Befragung wurde kein Einmalpreis getestet. Aufwand: sehr klein, `packages/shared/src/stufen.ts`.
31. **Soll der Test nach 7 Tagen von selbst enden oder in ein bezahltes Abo übergehen?**
    Jetzt: Er endet von selbst, ohne Zahlung. In den Stores ist der automatische Übergang üblich. Aufwand: mit der echten Zahlung zusammen klein.
32. **Welches Fahrzeug soll nach Ablauf frei bleiben?**
    Jetzt: das zuerst angelegte. Bei den anderen ist nur Neues gesperrt. Aufwand für eine freie Wahl: klein bis mittel.
33. **Darf man auf der Webseite billiger kaufen als in der App?**
    Jetzt: überall derselbe Preis, noch ohne echte Zahlung. Aufwand: erst mit der Zahlung.
34. **Soll „Vollgetankt“ nach dem Scannen eines Tankbelegs schon an sein?**
    Jetzt: ja, wie im normalen Formular. Der Beleg sagt es nicht. Aufwand: sehr klein.
35. **Der QR-Code auf der Webseite öffnet die Webseite im Handy-Browser, nicht die App. Reicht das?**
    Jetzt: ja. Die App direkt zu öffnen geht erst, wenn sie im Store ist. Aufwand: klein.
36. **Kannst du mir 10 bis 20 Fotos echter Belege geben?**
    Die Trefferquote ist mit künstlichen Belegen gemessen. Nur echte Fotos zeigen, was im Alltag ankommt. Aufwand: klein.
37. **Soll die Mappe Emojis, chinesische und arabische Zeichen richtig darstellen?**
    Jetzt: Jedes solche Zeichen erscheint als „□“, dazu ein Hinweis unten auf der Seite. Für echte Zeichen braucht es zusätzliche freie Schriften (Noto-Familie, Lizenz OFL). Die chinesische Schrift macht das Projekt um mehrere MB größer. Arabisch läuft von rechts nach links und braucht Zusatzarbeit. Aufwand: mittel.
38. **Soll die Tankanzeige auf der Webseite bei sehr großer Schrift kleiner werden?**
    Jetzt: Bei 200 % Schrift am Handy steht sie allein und füllt fast den Bildschirm. Aufwand: klein.
39. **Darf die Startseite bei sehr großer Schrift das Zeichen „Fällig“ und den Pfeil in den Listen weglassen?**
    Jetzt: ja, der rote Text „seit X Tagen überfällig“ bleibt stehen. Aufwand: klein.
40. **Soll der Knopf „Zum Fahrzeug“ im dunklen Modus heller sein?**
    Jetzt: Bei einem Fahrzeug ohne Foto hebt er sich kaum vom Hintergrund ab. Aufwand: sehr klein.
41. **Darf „Noch kein Konto?“ am Handy über dem Anmelde-Knopf stehen?**
    Jetzt: ja. Der Knopf steht fest unten, damit er immer sichtbar ist. Aufwand: klein.
42. **Auf kleinen Handys (unter 700 px Höhe) und bei großer Schrift fehlt das grüne Auto auf der Anmeldung. In Ordnung?**
    Jetzt: ja, sonst wären die Felder nicht ohne Rollen zu sehen. Aufwand: klein.
43. **Der Fahrzeugname steht jetzt fest oben und zusätzlich groß unter dem Foto. Soll einer weg?**
    Jetzt: beide. Aufwand: sehr klein.
44. **Sollen die drei Stufen auf dem iPad hochkant nebeneinander stehen?**
    Jetzt: untereinander, im Querformat nebeneinander. Aufwand: klein.
