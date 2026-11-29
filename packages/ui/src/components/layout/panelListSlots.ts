import { defineSlots } from "../slotsLogic";

/**
 * Partes de `panelList` (ver `slotCatalog.ts` para el contrato).
 *
 * `indicator` es la píldora que se desliza detrás del ítem activo: la ubica JS por ref, así que su
 * posición no se retoca desde CSS, pero su color, su radio y su sombra sí (es lo único que cada
 * lista define del motor compartido). Mismo caso que `rail.indicator` y `tabs.indicator`.
 *
 * Los dos elementos los dibuja `CtxSlidingList`, que es INTERNO y lo comparten tres dueños
 * públicos. Por eso no tiene tabla propia: cada dueño le pasa sus partes ya resueltas (`slot(…)`)
 * y el `data-slot` nombra al dueño, que es quien el consumidor realmente usa.
 */
export const PANEL_LIST_SLOTS = defineSlots("panelList", {
  root: "kapi-ctxlist",
  indicator: "kapi-ctxlist__indicator"
} as const);
