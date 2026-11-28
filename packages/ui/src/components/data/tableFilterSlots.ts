import { defineSlots } from "../slotsLogic";

/**
 * Partes de `tableFilter` (ver `slotCatalog.ts`). Vive junto al componente para que su CSS lo siga.
 *
 * Sin `root`: el filtro se dibuja dentro de un `KapiInputGroup`, que ya recibe `className`.
 *
 * El selector de columna NO es una parte: lo dibuja un `KapiSelect`, que tiene `data-slot` propio y
 * no reenvía el de afuera (ver `NOT_A_SLOT`). Se retoca por `[data-slot="select-root"]` adentro de
 * este filtro, o por su clase.
 */
export const TABLE_FILTER_SLOTS = defineSlots("tableFilter", {
  field: "kapi-tablefilter__field",
  count: "kapi-tablefilter__count"
} as const);
