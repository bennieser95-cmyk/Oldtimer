/**
 * Lange Messung, mit gesperrtem Netz. Aus apps/web:
 *   node --require ./tests/belege/netzsperre.cjs tests/belege/messen.ts [gruppe]
 * Ohne Gruppe laufen beide, und ergebnis.md wird neu geschrieben.
 */
import { writeFile } from "node:fs/promises";
import { beenden, erkennen } from "../../src/server/beleg/erkennung.ts";
import { ENTWICKLUNG } from "./entwicklung.ts";
import { ZURUECK } from "./zurueck.ts";
import { zeichnen, type Muster } from "./zeichnen.ts";

/** Verlauf auf den zurückgehaltenen Belegen, von Hand nachgetragen. */
const RUNDEN = `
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
`;

const FELDER = ["datum", "betragCent", "art", "liter"] as const;
const wahl = process.argv.slice(2)[0];
const gruppen: Record<string, Muster[]> = { entwicklung: ENTWICKLUNG, zurueck: ZURUECK };
let bericht = "# Messung der Belegerkennung\n\nErzeugt von `messen.ts` mit gesperrtem Netz. Alle Belege sind künstlich (siehe zeichnen.ts), echte Fotos wurden nicht gemessen.\n" + RUNDEN + "„leer“ heißt: null, obwohl der Beleg den Wert zeigt. „richtig“ schließt gewolltes null ein.\n";

for (const [gruppe, muster] of Object.entries(gruppen)) {
  if (wahl && wahl !== gruppe) continue;
  const summe = Object.fromEntries(FELDER.map((f) => [f, { richtig: 0, leer: 0, FALSCH: 0 }]));
  const zeilen: string[] = [];
  const zeiten: number[] = [];
  for (const m of muster) {
    const bild = await zeichnen(m);
    const start = performance.now();
    const ist = await erkennen(bild);
    zeiten.push(performance.now() - start);
    const urteile = FELDER.map((f) => {
      const u = ist[f] === m.soll[f] ? "richtig" : ist[f] === null ? "leer" : "FALSCH";
      summe[f][u]++;
      return u === "FALSCH" ? `FALSCH (${ist[f]} statt ${m.soll[f]})` : u;
    });
    zeilen.push(`| ${m.name} | ${urteile.join(" | ")} | ${(zeiten.at(-1)! / 1000).toFixed(1)} |`);
    console.log(zeilen.at(-1));
  }
  const falsch = FELDER.reduce((n, f) => n + summe[f].FALSCH, 0);
  const sortiert = [...zeiten].sort((a, b) => a - b);
  bericht += `\n## ${gruppe === "zurueck" ? "Zurückgehalten" : "Entwicklung"} (${muster.length} Belege)\n\nFalsche Werte: **${falsch}**. Dauer je Beleg: Median ${(sortiert[sortiert.length >> 1] / 1000).toFixed(1)} s, höchstens ${(sortiert.at(-1)! / 1000).toFixed(1)} s (der erste enthält den Start des Workers).\n\n`
    + `| Feld | richtig | leer | FALSCH |\n|---|---|---|---|\n${FELDER.map((f) => `| ${f} | ${summe[f].richtig}/${muster.length} | ${summe[f].leer} | ${summe[f].FALSCH} |`).join("\n")}\n\n`
    + `| Beleg | datum | betragCent | art | liter | s |\n|---|---|---|---|---|---|\n${zeilen.join("\n")}\n`;
}
await beenden();
if (!wahl) await writeFile(new URL("ergebnis.md", import.meta.url), bericht);
else console.log(bericht);
