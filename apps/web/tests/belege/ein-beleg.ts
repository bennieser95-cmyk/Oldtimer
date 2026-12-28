/** Liest einen erzeugten Tankbeleg. Der Test startet das mit gesperrtem Netz. */
import { beenden, erkennen } from "../../src/server/beleg/erkennung.ts";
import { ENTWICKLUNG } from "./entwicklung.ts";
import { zeichnen } from "./zeichnen.ts";

console.log(JSON.stringify(await erkennen(await zeichnen(ENTWICKLUNG[0]))));
await beenden();
