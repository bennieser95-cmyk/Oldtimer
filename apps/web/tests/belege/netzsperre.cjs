// Vorab geladen (--require), gilt auch im Thread von tesseract.js: Jeder Netzzugriff beendet den Lauf mit Fehler.
const net = require("node:net");
const sperre = () => { throw new Error("NETZ GESPERRT"); };
net.Socket.prototype.connect = sperre;
globalThis.fetch = async () => sperre();
