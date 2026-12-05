import { defineSlots } from "../slotsLogic";

/**
 * Partes de `filterPill` (ver `slotCatalog.ts`).
 *
 * La píldora en sí sale de la receta de chip compartida, así que acá sólo está lo propio: el contador
 * de cuántos filtros lleva aplicados y el tilde de la píldora elegida.
 */
export const FILTER_PILL_SLOTS = defineSlots("filterPill", {
  count: "kapi-filterpill__count",
  check: "kapi-filterpill__check"
} as const);
