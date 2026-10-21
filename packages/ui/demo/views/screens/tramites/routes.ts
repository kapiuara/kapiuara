import { diasEnEstado, estadoDef, type Tramite } from "../../mock/tramites";

/** Secciones del grupo "Pantallas" que forman la app de Trámites. */
export const TRAMITES_SECTIONS = {
  inicio: "tramites-inicio",
  listado: "tramites",
  detalle: "tramite"
} as const;

/** Parámetro de `#/pantallas/tramites/nuevo`: abre el alta desde cualquier pantalla. */
export const NUEVO_PARAM = "nuevo";

/**
 * Texto del plazo del estado actual: "Día N de M" (dentro del plazo), "N días de demora" (lo superó),
 * "Sin plazo" (el estado no tiene) o "Finalizado" (estado final).
 */
export const plazoTexto = (t: Tramite): string => {
  const def = estadoDef(t.tipo, t.estado);
  if (def.final) return "Finalizado";
  if (def.plazoDias === undefined) return "Sin plazo";
  const dias = diasEnEstado(t);
  return dias > def.plazoDias
    ? `${dias - def.plazoDias} días de demora`
    : `Día ${Math.max(dias, 1)} de ${def.plazoDias}`;
};
