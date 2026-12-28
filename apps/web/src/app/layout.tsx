import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { APP_NAME, FARBEN, RADIUS } from "@oldtimer/shared";
import { Anbieter } from "@/components/anbieter";
import "./globals.css";

const schrift = Plus_Jakarta_Sans({ variable: "--schrift", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description: "Oldtimer, Technik, Termine und Kosten an einem Ort.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: FARBEN.hell.hintergrund },
    { media: "(prefers-color-scheme: dark)", color: FARBEN.dunkel.hintergrund },
  ],
};

const variablen = [
  ...(Object.keys(FARBEN.hell) as (keyof typeof FARBEN.hell)[]).map((k) => `--${k}:light-dark(${FARBEN.hell[k]},${FARBEN.dunkel[k]})`),
  ...Object.entries(RADIUS).map(([k, v]) => `--r-${k}:${v}px`),
].join(";");

/** Läuft vor dem ersten Bild, damit die gewählte Darstellung nicht aufblitzt. Gegenstück: lib/thema.ts */
const THEMA_SKRIPT = `try{var t=localStorage.getItem("thema");if(t)document.documentElement.dataset.thema=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={schrift.variable} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: `:root{${variablen}}` }} />
        <script dangerouslySetInnerHTML={{ __html: THEMA_SKRIPT }} />
      </head>
      <body>
        <Anbieter>{children}</Anbieter>
      </body>
    </html>
  );
}
