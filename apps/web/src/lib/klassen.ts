/** Verbindet Klassennamen und lässt leere weg. */
export const kl = (...teile: (string | false | null | undefined)[]) => teile.filter(Boolean).join(" ");
