import { LOKAL } from "./umgebung.ts";

/** HIER später den Mailversand anschließen (z. B. Resend). Lokal steht die Nachricht im Server-Protokoll. */
export async function mailSenden(mail: { an: string; betreff: string; text: string }) {
  if (LOKAL) console.info(`\n--- E-Mail an ${mail.an}: ${mail.betreff}\n${mail.text}\n---\n`);
  else console.error(`E-Mail „${mail.betreff}“ nicht verschickt: Es ist kein Mailversand eingerichtet (src/server/mail.ts).`);
}
