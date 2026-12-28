import path from "node:path";
import { defineConfig } from "vitest/config";

const web = path.resolve(import.meta.dirname, "../..");

export default defineConfig({
  resolve: { alias: { "@": path.join(web, "src") } },
  test: {
    root: web,
    // Tests unter src brauchen keine Datenbank, laufen aber im selben Aufruf mit.
    include: ["tests/api/**/*.test.ts", "src/**/*.test.ts"],
    globalSetup: "tests/api/aufbau.ts",
    testTimeout: 20_000,
    // Nacheinander: Die Belegerkennung lastet sonst alle Kerne aus und verfälscht die Zeitmessung der Mappe.
    fileParallelism: false,
  },
});
