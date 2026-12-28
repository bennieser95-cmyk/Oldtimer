import { Marke, Silhouette } from "@/components/marke";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <Marke />
        <div className="mx-auto my-auto w-full max-w-sm py-12">{children}</div>
      </main>
      <aside className="relative m-4 ml-0 hidden overflow-hidden rounded-karte bg-leiste p-12 text-auf-leiste lg:flex lg:flex-col lg:justify-between">
        <p className="max-w-[12ch] text-[clamp(2.5rem,4.2vw,4.25rem)] leading-[1.05] font-medium tracking-[-0.035em]">Alle Oldtimer an einem Ort.</p>
        <Silhouette className="absolute top-1/2 left-12 w-[135%] max-w-none -translate-y-[20%] text-akzent" />
      </aside>
    </div>
  );
}
