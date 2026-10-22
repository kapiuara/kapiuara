import { useMemo } from "react";
import { isDemorado, isFinal, meToca, type Tramite } from "../../mock/tramites";
import { useTramitesStore } from "./store";

/*
 * Avisos de Trámites: una sola fuente para la bandeja de "Mi trabajo", el panel y el rail.
 *
 * Patrón de integración: ninguna vista le escribe al rail ni al panel. Las acciones cambian el store
 * (en un sistema real: el backend, y después se invalida la consulta de avisos), los avisos se derivan
 * de ese estado y los ítems de navegación los toman como `badge`. Así el rail, el panel y la pantalla
 * muestran siempre el mismo número.
 */
/** Bandejas de "Mi trabajo". */
export type TramitesBandeja = "toca" | "curso" | "demorados";

export const bandejasDe = (tramites: Tramite[]): Record<TramitesBandeja, Tramite[]> => {
  const abiertos = tramites.filter((t) => !isFinal(t));
  return {
    toca: tramites.filter(meToca),
    curso: abiertos.filter((t) => t.misRoles.length === 0),
    demorados: abiertos.filter((t) => isDemorado(t))
  };
};

export type TramitesAvisos = { pendientes: number; demorados: number };

export const avisosDe = (tramites: Tramite[]): TramitesAvisos => {
  const b = bandejasDe(tramites);
  return { pendientes: b.toca.length, demorados: b.demorados.length };
};

export const useTramitesAvisos = (): TramitesAvisos => {
  const { tramites } = useTramitesStore();
  return useMemo(() => avisosDe(tramites), [tramites]);
};
