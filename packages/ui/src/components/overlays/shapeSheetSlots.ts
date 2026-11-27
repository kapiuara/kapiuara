import { defineSlots } from "../slotsLogic";

/**
 * Partes de `shapeSheet` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root` es el contenedor que se transforma (el FAB crece hasta ser el panel); `fab` es el botón circular,
 * `sheet` el panel con su cabecera (`head`, `title`, `close`) y su `body`. `--open` es el estado de la raíz.
 */
export const SHAPE_SHEET_SLOTS = defineSlots("shapeSheet", {
  root: "kapi-shape",
  fab: "kapi-shape__fab",
  sheet: "kapi-shape__sheet",
  head: "kapi-shape__head",
  title: "kapi-shape__title",
  close: "kapi-shape__close",
  body: "kapi-shape__body"
} as const);
