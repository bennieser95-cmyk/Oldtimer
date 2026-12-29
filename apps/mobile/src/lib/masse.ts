/** Abstände und Schriften, gleich wie im Web (docs/design.md). */
export const RAND = 20;
/** Ab dieser Breite (iPad, großes Fenster) stehen Inhalte in zwei Spalten. */
export const BREIT = 700;
/** Breiter werden Inhalte nie, sonst sind Zeilen quer auf dem iPad kaum zu lesen. */
export const INHALT_MAX = 1100;
export const TIPP = 44;
/** Höhe der schwebenden Leiste samt Luft. Listen brauchen unten so viel Platz plus insets.bottom. */
export const LEISTE_PLATZ = 96;

export const SCHRIFT = {
  400: "PlusJakartaSans-400", 500: "PlusJakartaSans-500", 600: "PlusJakartaSans-600", 700: "PlusJakartaSans-700",
} as const;

export const TEXTART = {
  anzeige: { fontSize: 40, lineHeight: 48, letterSpacing: -1.2, fontFamily: SCHRIFT[500] },
  titel: { fontSize: 28, lineHeight: 34, letterSpacing: -0.56, fontFamily: SCHRIFT[500] },
  zahl: { fontSize: 20, lineHeight: 26, letterSpacing: -0.6, fontFamily: SCHRIFT[500] },
  abschnitt: { fontSize: 20, lineHeight: 26, letterSpacing: -0.2, fontFamily: SCHRIFT[600] },
  text: { fontSize: 16, lineHeight: 24, fontFamily: SCHRIFT[400] },
  stark: { fontSize: 16, lineHeight: 24, fontFamily: SCHRIFT[600] },
  klein: { fontSize: 14, lineHeight: 20, fontFamily: SCHRIFT[500] },
  mini: { fontSize: 12, lineHeight: 16, fontFamily: SCHRIFT[500] },
} as const;
