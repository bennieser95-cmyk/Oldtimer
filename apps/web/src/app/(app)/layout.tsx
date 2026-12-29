import { Navigation } from "@/components/navigation";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#inhalt" className="sr-only z-50 rounded-pille bg-text px-5 py-3 font-semibold text-hintergrund focus:not-sr-only focus:fixed focus:top-4 focus:left-4">Zum Inhalt springen</a>
      <Navigation />
      <main id="inhalt" tabIndex={-1} className="mx-auto min-h-[calc(100dvh-5.5rem)] px-[min(1rem,5vw)] pt-6 pb-32 outline-none sm:px-6 lg:px-8 lg:pb-16">{children}</main>
    </>
  );
}
