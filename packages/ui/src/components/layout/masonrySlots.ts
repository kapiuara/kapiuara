import { defineSlots } from "../slotsLogic";

/**
 * Partes de `masonry` (ver `slotCatalog.ts` para el contrato).
 *
 * `item` es el envoltorio que el componente pone alrededor de CADA hijo y es el que lleva el
 * `grid-row-end: span N` medido; su `margin-bottom` es la separación vertical del empaque (ver
 * `KapiMasonry.css`), así que pisarlo desalinea el grano. Lo que se retoca desde acá es el resto:
 * fondo, borde, radio de cada celda.
 */
export const MASONRY_SLOTS = defineSlots("masonry", {
  root: "kapi-masonry",
  item: "kapi-masonry__item"
} as const);
