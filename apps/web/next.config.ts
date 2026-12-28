import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@oldtimer/shared"],
  serverExternalPackages: ["pdfkit", "sharp", "pg", "tesseract.js"],
  // Handy und andere Rechner im WLAN dürfen den Entwicklungsserver benutzen.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", ...Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*.*`)],
  // Die Mappe liest ihre Schriften zur Laufzeit; der Schlüssel ist ein Muster, darum * statt [id].
  outputFileTracingIncludes: {
    "/api/fahrzeuge/*/mappe": ["./src/server/mappe/schrift/**/*"],
    "/api/export": ["./src/server/mappe/schrift/**/*"],
    // Die Belegerkennung lädt Sprachdatei, Thread und Kern erst zur Laufzeit von der Platte.
    "/api/belege": ["@tesseract.js-data/deu/4.0.0_best_int/*", "tesseract.js/src/**/*", "tesseract.js-core/*", "{bmp-js,is-url,node-fetch,regenerator-runtime,wasm-feature-detect,zlibjs}/**/*"].map((p) => `../../node_modules/${p}`),
  },
  // Daten und lokale Datenbank gehören nie in ein Deployment.
  outputFileTracingExcludes: { "/*": ["./.data/**/*"], "next-server": ["./.data/**/*"] },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
