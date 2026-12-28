/** Gemessen aus „ui ref/farbschema.jpg“ und „Konzept.jpg“. Quelle für App und Webseite. */
export const FARBEN = {
  hell: {
    hintergrund: "#F3F3F3", flaeche: "#FFFFFF", flaeche2: "#EFEFED", linie: "#E2E2E0",
    text: "#0E0E0C", text2: "#62625E", leiste: "#0E0E0C", aufLeiste: "#FFFFFF",
    akzent: "#B0E97E", akzentKraeftig: "#89E949", aufAkzent: "#0E0E0C",
    ok: "#2F7A12", bald: "#8A5A00", faellig: "#B3261E",
  },
  dunkel: {
    hintergrund: "#0E0E0C", flaeche: "#1A1A18", flaeche2: "#242422", linie: "#31312E",
    text: "#F3F3F3", text2: "#A5A5A0", leiste: "#242422", aufLeiste: "#FFFFFF",
    akzent: "#B0E97E", akzentKraeftig: "#89E949", aufAkzent: "#0E0E0C",
    ok: "#9BE36A", bald: "#F0B94A", faellig: "#FF8A80",
  },
} as const;
export const RADIUS = { karte: 24, feld: 16, pille: 999 } as const;
