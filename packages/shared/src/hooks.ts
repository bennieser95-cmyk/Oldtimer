import { createContext, createElement, useContext, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Api, Datei, Ohne } from "./api.ts";
import type { Stufenaktion } from "./stufen.ts";
import type { AufgabeEingabe, DokumentEingabe, Fahrzeug, FahrzeugEingabe, KostenEingabe, TankungEingabe, TerminEingabe } from "./schema.ts";

const Kontext = createContext<Api | null>(null);
export const ApiProvider = ({ api, children }: { api: Api; children: ReactNode }) => createElement(Kontext.Provider, { value: api }, children);
export function useApi(): Api {
  const api = useContext(Kontext);
  if (!api) throw new Error("ApiProvider fehlt");
  return api;
}

/** Nach jeder Änderung alles neu laden: Tankungen ändern km-Stand und Tank, Löschen eines Fahrzeugs alle Listen. */
function useAenderung<E, A>(tun: (api: Api, e: E) => Promise<A>) {
  const api = useApi(), qc = useQueryClient();
  return useMutation({ mutationFn: (e: E) => tun(api, e), onSuccess: () => qc.invalidateQueries({ queryKey: ["daten"] }) });
}

export function useFahrzeuge() {
  const api = useApi();
  return useQuery({ queryKey: ["daten", "fahrzeuge"], queryFn: api.fahrzeuge.liste });
}
/** Zeigt sofort den Stand aus der Garage und lädt im Hintergrund nach. */
export function useFahrzeug(id: string) {
  const api = useApi(), qc = useQueryClient();
  return useQuery({
    queryKey: ["daten", "fahrzeuge", id], queryFn: () => api.fahrzeuge.eins(id),
    placeholderData: () => qc.getQueryData<Fahrzeug[]>(["daten", "fahrzeuge"])?.find((f) => f.id === id),
  });
}
export const useFahrzeugNeu = () => useAenderung((api, e: FahrzeugEingabe) => api.fahrzeuge.neu(e));
export const useFahrzeugAendern = () => useAenderung((api, { id, ...e }: Partial<FahrzeugEingabe> & { id: string }) => api.fahrzeuge.aendern(id, e));
export const useFahrzeugLoeschen = () => useAenderung((api, id: string) => api.fahrzeuge.loeschen(id));
export const useBildHochladen = () => useAenderung((api, { id, datei }: { id: string; datei: Datei }) => api.fahrzeuge.bildHochladen(id, datei));
export const useBilderOrdnen = () => useAenderung((api, { id, ids }: { id: string; ids: string[] }) => api.fahrzeuge.bilderOrdnen(id, ids));
export const useBildLoeschen = () => useAenderung((api, id: string) => api.bildLoeschen(id));

export function useStufe() {
  const api = useApi();
  return useQuery({ queryKey: ["daten", "stufe"], queryFn: api.stufe });
}
export const useStufeAendern = () => useAenderung((api, aktion: Stufenaktion) => api.stufeAendern(aktion));
export function useBelegLesen() {
  const api = useApi();
  return useMutation({ mutationFn: (datei: Datei) => api.belegLesen(datei) });
}

type Name = "aufgaben" | "tankungen" | "termine" | "kosten" | "dokumente";
function listenHook<N extends Name>(name: N) {
  type T = Awaited<ReturnType<Api[N]["liste"]>>;
  /** Ohne fahrzeugId: Einträge aller Fahrzeuge. */
  return (fahrzeugId?: string) => {
    const api = useApi();
    return useQuery({ queryKey: ["daten", name, fahrzeugId ?? "alle"], queryFn: () => api[name].liste(fahrzeugId) as Promise<T> });
  };
}
export const useAufgaben = listenHook("aufgaben");
export const useTankungen = listenHook("tankungen");
export const useTermine = listenHook("termine");
export const useKosten = listenHook("kosten");
export const useDokumente = listenHook("dokumente");

export const useAufgabeNeu = () => useAenderung((api, e: AufgabeEingabe) => api.aufgaben.neu(e));
export const useTankungNeu = () => useAenderung((api, e: TankungEingabe) => api.tankungen.neu(e));
export const useTerminNeu = () => useAenderung((api, e: TerminEingabe) => api.termine.neu(e));
export const useKostenNeu = () => useAenderung((api, e: KostenEingabe) => api.kosten.neu(e));
export const useDokumentNeu = () => useAenderung((api, { datei, ...e }: DokumentEingabe & { datei: Datei }) => api.dokumente.neu(e, datei));

type MitId<E> = Ohne<E> & { id: string };
export const useAufgabeAendern = () => useAenderung((api, { id, ...e }: MitId<AufgabeEingabe>) => api.aufgaben.aendern(id, e));
export const useTankungAendern = () => useAenderung((api, { id, ...e }: MitId<TankungEingabe>) => api.tankungen.aendern(id, e));
export const useTerminAendern = () => useAenderung((api, { id, ...e }: MitId<TerminEingabe>) => api.termine.aendern(id, e));
export const useKostenAendern = () => useAenderung((api, { id, ...e }: MitId<KostenEingabe>) => api.kosten.aendern(id, e));
export const useDokumentAendern = () => useAenderung((api, { id, ...e }: MitId<DokumentEingabe>) => api.dokumente.aendern(id, e));
/** Löscht einen Eintrag einer beliebigen Liste. */
export const useEintragLoeschen = (name: Name) => useAenderung((api, id: string) => api[name].loeschen(id));
