# Design: Oldtimer Garage

Verbindlich für alle Bildschirme. Bei Widerspruch gelten Benjamins Bilder in `ui ref/`, dann diese Datei.
Stimmung: ruhig, hell, viel Luft. Das Fahrzeugfoto ist das Größte auf dem Schirm, Grün bleibt selten.

## Grundwerte

**Schrift:** Plus Jakarta Sans (OFL, wie in `farbschema.jpg`). Web über `next/font`, App aus `apps/mobile/assets/fonts`. Keine zweite Familie, keine Großbuchstaben-Zeilen, keine Emojis.

| Name | Größe/Zeile | Stärke | Web | App (`<Txt art>`) | Wofür |
|---|---|---|---|---|---|
| anzeige | 40/44 (App 48) | 500 | `text-anzeige` | `anzeige` | h1 am Desktop, Anmeldung |
| titel | 28/34 | 500 | `text-titel` | `titel` | h1 schmal, große Werte |
| zahl | 20/26 | 500 | – | `zahl` | Wert in `Wertkarte` |
| abschnitt | 20/26 | 600 | `text-abschnitt` | `abschnitt` | h2, Dialogtitel |
| text | 16/24 | 400 | `text-base` | `text`, `stark` | Fließtext, Felder |
| klein | 14/20 | 500 | `text-klein` | `klein` | Beschriftung, Zusatz |
| mini | 12/16 | 500 | `text-mini` | `mini` | nur Einheiten |

Zahlen in Tabellen mit `tabular-nums`, sonst nicht. Formatieren nur mit `zahlText`, `kmText`, `euroText`, `barText`, `datumText`.

**Abstände:** 4, 8, 12, 16, 20, 24, 32. Zwischen Karten 16, in Karten 20, zwischen Abschnitten 24 bis 32. Seitenrand App 20, Web schmal 16, Desktop 32.
**Radien:** Karte, Bild, Dialog 24. Feld 16. Knopf, Chip, Leiste rund. Nichts anderes.
**Schatten:** nur an der schwebenden Leiste, an Hinweisen und an der offenen Liste des `Auswahlfeld`. Karten haben keinen Schatten und keinen Rand. Karten nie ineinander.

**Farben:** nur Namen aus `packages/shared/src/farben.ts`, nie Hexwerte. Web `bg-flaeche`, `text-text2`; App `useFarben()`.
- `hintergrund` Seite, `flaeche` Karte, `flaeche2` Kreis hinter Symbolen, `linie` Trennlinie.
- `text` ist zugleich die Farbe des Hauptknopfs (Schrift dann `hintergrund`).
- `akzent` nur für: aktives Ziel der Leiste, Kreis in der Pille, Haken der gewählten Zeile im `Auswahlfeld`, Füllung des `SchiebeKnopf`, eingeschalteter Schalter. `akzentKraeftig` nur für gefüllte Balken.
- Grün ist auf hellem Grund nie Schriftfarbe (1,4:1). Für „in Ordnung“ gibt es `ok`.
- Felder und Nebenknöpfe wechseln ihren Grund selbst: weiß auf der Seite, grau auf Karten und in Dialogen.

Nachgerechnet, jeweils der schlechteste Wert auf `hintergrund`, `flaeche`, `flaeche2` (Ziel 4,5):

| | text | text2 | ok | bald | faellig |
|---|---|---|---|---|---|
| hell | 16,8 | 5,3 | 4,7 | 5,2 | 5,7 |
| dunkel | 14,0 | 6,3 | 10,1 | 8,7 | 6,8 |

Schrift auf Grün 12,7, auf der Leiste 15,5. Unter 3:1 liegen im hellen Modus nur Flächen: gefüllte Balken (1,4) und Feldgrund (1,1). Deshalb steht am Balken immer die Zahl und am Feld immer die Beschriftung.

**Symbole:** lucide, 20 px, im Knopf 18 bis 20, Linienstärke Standard. Feste Bedeutungen: Start `House`, Garage `CarFront`, Termine `CalendarDays`, Kosten `Wallet`, Konto `CircleUserRound`, Tanken `Fuel`, Kilometer `Route`, Reifendruck `Gauge`, Reifen `CircleGauge`, Motor `Cog`, Öl `Droplets`, Aufgaben `ListChecks`, Datenblatt `FileText`, Dokumente `Folder`, Bilder `Images`, neu `Plus`, ändern `Pencil`, löschen `Trash2`.

**Bewegung:** 150 ms für Farbe und Druck (`scale 0.97`), 180 ms für Dialoge. Fahrzeugbilder bewegen sich beim Zeigen nicht (Entscheidung von Benjamin, 28.12.2026). Nichts bewegt sich beim Scrollen, keine Zählanimationen. Seitenwechsel sofort. „Weniger Bewegung“ schaltet alles ab.

**Ampel:** immer `AmpelAnzeige`, also Symbol und Wort. Text aus `pruefpunkte()` als Hinweis daneben.

**Bilder:** Nutzerfotos sind normale Fotos mit Hintergrund. Immer formatfüllend im Rahmen, 16:10 in Listen, 16:11 groß. Kein Freisteller, kein Verlauf, kein Text auf dem Foto außer einer schwarzen Pille mit dem Namen (`bg-leiste`, Garage). Ohne Foto erscheint die eigene Silhouette, nie ein fremdes Beispielbild. Beides macht `Fahrzeugbild`.

**Texte:** Du, kurze Sätze. Knöpfe nennen die Handlung: „Fahrzeug anlegen“, nicht „OK“. Keine Erklärzeilen unter Überschriften oder Bildern.

## Aufbau

**Web ab 1024 px:** Navigation oben: Logo links, schwarze Pille mit Symbol und Text in der Mitte, Konto rechts. **Nie eine Seitenleiste** (Entscheidung von Benjamin, 28.12.2026). Inhalt über die ganze Breite in Spalten, ohne seitliche Ränder und ohne Scrollleisten (Entscheidung von Benjamin, 28.12.2026). Listen als Raster oder Tabelle, Einzelheiten daneben statt auf einer neuen Seite, Formulare im `Dialog`. **Darunter:** eine Spalte, schwebende Pille unten, Dialog als Blatt von unten. Nicht einfach die App vergrößern.
Seiten liegen in `src/app/(app)/…` und beginnen mit `Seitenkopf`. Neue Hauptziele auch in `src/proxy.ts` eintragen.

**App:**
- `src/app/(tabs)/`: die fünf Tabs, `Bildschirm mitLeiste`.
- `src/app/fahrzeug/[id]/…`: Seiten über den Tabs, `Kopf zurueck`.
- `src/app/formular/…`: jedes Formular als eigene Route, `Formularseite`. Öffnen mit `router.push("/formular/tankung?fahrzeugId=…")`, nach dem Speichern `router.back()` und `hinweis("Gespeichert")`.
- Diese drei sind in `src/app/_layout.tsx` geschützt. Ein neuer Ordner daneben muss dort in den Schutz.
- Lange Listen: `Seite kopf={…}`, darin `FlatList` mit `contentContainerStyle={useListenrand(true)}`.
- Der Kopf steht fest unter der Statusleiste (`<Bildschirm kopf={<Kopf … />}>`), der Inhalt rollt nie dahinter.
- iPad und große Fenster ab 700 px (`useBreit`): zwei Spalten mit `Spalten`, Formulare und Anmeldung mittig.
- Große Systemschrift (`useGross` aus `ui/karte`): Werte rutschen unter den Text, nichts Wichtiges wird gekürzt.

## Bildschirme

- **Start:** Begrüßung („Guten Morgen,“ grau, Name schwarz). App wie `Konzept.jpg`: links `Balkenanzeige` Tank, rechts zwei `Wertkarte` und darunter eine Karte mit dem nächsten Termin, dann das große Foto, darauf unten die schwarze Pille „Zum Fahrzeug“ (`art="pille"`). Mehrere Fahrzeuge: Wechsel über Chips. Desktop: Foto links groß, Balken daneben, rechts Werte und Zustand, darunter offene Aufgaben und Termine in zwei Spalten.
- **Garage:** Suche, `Segment` Marke | Kennzeichen, große Fotokarten mit schwarzer Namenspille unten links. Desktop drei Spalten. Knopf „Fahrzeug anlegen“ rechts oben, in der App als rundes Plus.
- **Fahrzeug:** Foto oben, Name, Saison, `Chip` für Kilometer und Kennzeichen. Darunter Abschnitte mit `Abschnittstitel`: Zustand, Tanken, Reifendruck, Motor, Aufgaben, Datenblatt, Dokumente. Desktop: Foto und Datenblatt links, Technik und Einträge rechts.
- **Datenblatt:** eine Karte mit `Datenliste`, Stift rechts oben.
- **Reifendruck:** zwei Karten Vorne/Hinten nebeneinander, Istwert groß, Soll klein, darunter `AmpelAnzeige`.
- **Termine:** überfällige zuerst, dann nach Monat gruppiert. Desktop als Liste mit fester Datumsspalte.
- **Kosten:** Jahressumme als `anzeige`, zwölf senkrechte Monatsbalken (`akzentKraeftig`, Betrag am Balken), Liste je Kategorie.
- **Konto:** Name und E-Mail, `Themawahl`, Abmelden, Konto löschen ganz unten.
- **Anmeldung:** Formular links, schwarze Fläche mit Silhouette rechts; in der App Silhouette über dem Formular. Fertig.

## Bausteine

Gleiche Namen auf beiden Plattformen, Web in `apps/web/src/components`, App in `apps/mobile/src/components`. Erst hier suchen, nichts nachbauen.

| Baustein | Datei | Beispiel |
|---|---|---|
| Knopf | `ui/knopf` | `<Knopf symbol={Plus} onClick={…}>Fahrzeug anlegen</Knopf>`, Arten `haupt neben still gefahr pille`, dazu `laedt`, `nurSymbol` (Text wird Beschriftung). Web-Link: `<KnopfLink href>`. App: `onPress` |
| SchiebeKnopf | `ui/schiebeknopf` | nur Anmeldung: grünen Kreis nach rechts schieben, die Pille füllt sich im selben Grün. Eingabetaste und Vorleseprogramme lösen ihn ohne Schieben aus |
| Karte, Wertkarte, Abschnittstitel, Datenliste | `ui/karte` | `<Datenliste zeilen={[["Marke", f.marke], ["Farbe", f.farbe]]} />`, leer wird „Keine Angabe“. App zusätzlich `Kreis` |
| Felder | `ui/feld` | `<Textfeld label="Marke" wert={marke} onWert={setMarke} fehler={f.felder.marke} />`, `<Zahlfeld einheit="km" />` (Zahl, null oder NaN), `<Auswahlfeld optionen={TEXTE.getriebe} leer="Keine Angabe" />` (eigene Liste, nie ein `<select>` des Browsers), `<Schalter />` |
| Mehrzeilig | `ui/feld` | Web `<Mehrzeilig />`, App `<Textfeld mehrzeilig />` |
| Datum, Uhrzeit | Web `ui/feld`, App `ui/datumfeld` | `<Datumfeld wert={iso} onWert={…} />`. Uhrzeit: Web `<Textfeld type="time" />`, App `<Datumfeld art="zeit" />` |
| Segment, Chip | `ui/auswahl` | `<Segment label="Sortieren" optionen={{ marke: "Marke", kennzeichen: "Kennzeichen" }} wert onWert />`, `<Chip symbol={Route}>{kmText(f.kmStand)}</Chip>` |
| AmpelAnzeige, Balkenanzeige | `ui/anzeige` | `<Balkenanzeige prozent={f.tankstandPct} titel="Tank" />`, füllt die Höhe der Nachbarspalte |
| Dialog, Bestaetigung | Web `ui/dialog`, App `ui/blatt` (`Blatt`) | `<Bestaetigung offen onSchliessen titel="Porsche löschen?" text="…" knopf="Fahrzeug löschen" aktion={() => loeschen.mutateAsync(id)} />` |
| Skeleton, Leerzustand, Fehlerzustand | `ui/zustand` | `<Fehlerzustand fehler={q.error} erneut={q.refetch} />` |
| Hinweis | `@oldtimer/shared/hinweis` | `hinweis("Gespeichert")`, `hinweis("…", "fehler")` |
| Fahrzeugbild | `ui/fahrzeugbild` | Web `<Fahrzeugbild fahrzeug={f} sizes="33vw" className="aspect-[16/10]" />`, App `style={{ aspectRatio: 1.6 }}` |
| Themawahl | `ui/themawahl` | `<Themawahl />` |
| Grenze der Stufe (Web) | `stufe` | `const sperre = useSperre()`, `sperre.neu(fahrzeugId, oeffnen)`, `sperre.fahrzeugNeu(oeffnen)`, dazu `{sperre.dialog}` |
| Beleg scannen (Web) | `eintraege/beleg` | `<BelegKnopf autos={autos} fahrzeugId={id} />`, am Computer mit Weg übers Handy und QR-Code |
| Seitenkopf (Web) | `seitenkopf` | `<Seitenkopf titel="Garage" aktionen={…} />` |
| Kopf, Bildschirm, Formularseite (App) | `bildschirm` | siehe `(tabs)/konto.tsx` |

**Laden und Fehler**, überall gleich:
```tsx
const q = useFahrzeuge();
if (q.isPending) return <Skeleton … />;            // Form des späteren Inhalts
if (q.isError && !q.data) return <Fehlerzustand fehler={q.error} erneut={q.refetch} />;
if (!q.data.length) return <Leerzustand … />;
```

**Formular**, überall gleich (`useFormular` aus `@oldtimer/shared/formular`). Die Prüfung macht der Server, `felder` trägt dieselben Namen wie das Schema:
```tsx
const neu = useTankungNeu();
const f = useFormular(async () => { await neu.mutateAsync({ … }); hinweis("Gespeichert"); schliessen(); });
<Zahlfeld label="Liter" wert={liter} onWert={setLiter} fehler={f.felder.liter} />
<Knopf laedt={f.laedt} onClick={f.senden}>Speichern</Knopf>
```
Unlesbare Zahlen (NaN) meldet der API-Client selbst am passenden Feld. Ausnahme Geld: `betragCent` heißt anders als dein Euro-Feld, Fehler also über `f.felder.betragCent` anzeigen; `Math.round(NaN)` bleibt NaN.
Geld: Feld in Euro, senden mit `Math.round(euro * 100)`.
