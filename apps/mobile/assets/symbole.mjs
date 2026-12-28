// Erzeugt App-Symbol, Android-Ebenen, Startbild und Favicon aus der eigenen Zeichnung.
// Aufruf: node apps/mobile/assets/symbole.mjs
import sharp from "sharp";

const PFAD =
  "M20 84C12 82 9 73 12 64C15 55 29 51 46 49C70 46 96 45 118 44C129 32 143 21 161 18C183 14 207 18 228 30C240 37 250 42 262 44C280 46 297 50 303 60C308 69 306 80 298 84L277 84A27 27 0 0 0 223 84L99 84A27 27 0 0 0 45 84ZM131 44L180 44L180 24.5C158 23 143 31 131 44ZM186 44L236 44C221 31 205 25 186 24.5ZM72 63A21 21 0 1 0 72 105A21 21 0 1 0 72 63ZM72 72A12 12 0 1 1 72 96A12 12 0 1 1 72 72ZM250 63A21 21 0 1 0 250 105A21 21 0 1 0 250 63ZM250 72A12 12 0 1 1 250 96A12 12 0 1 1 250 72ZM72 79A5 5 0 1 0 72 89A5 5 0 1 0 72 79ZM250 79A5 5 0 1 0 250 89A5 5 0 1 0 250 79Z";
const GRUEN = "#B0E97E", SCHWARZ = "#0E0E0C";

const wagen = (breite, farbe) => {
  const h = (breite * 93) / 299;
  return `<svg x="${(1024 - breite) / 2}" y="${(1024 - h) / 2}" width="${breite}" height="${h}" viewBox="8 14 299 93"><path fill="${farbe}" fill-rule="evenodd" d="${PFAD}"/></svg>`;
};
const bild = (name, groesse, inhalt, deckend) => {
  const p = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">${inhalt}</svg>`)).resize(groesse);
  return (deckend ? p.flatten({ background: GRUEN }) : p).png().toFile(new URL(`images/${name}.png`, import.meta.url).pathname.replace(/^\/(\w:)/, "$1"));
};
const kreis = `<circle cx="512" cy="512" r="512" fill="${GRUEN}"/>`;

await Promise.all([
  bild("icon", 1024, wagen(800, SCHWARZ), true), // Der App Store nimmt kein durchsichtiges Symbol.
  bild("android-vordergrund", 1024, wagen(600, SCHWARZ)), // Android schneidet außen ein Drittel weg.
  bild("android-einfarbig", 1024, wagen(600, "#FFFFFF")),
  bild("startbild", 1024, kreis + wagen(760, SCHWARZ)),
  bild("favicon", 64, kreis + wagen(860, SCHWARZ)),
]);
