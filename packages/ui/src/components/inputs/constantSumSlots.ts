import { defineSlots } from "../slotsLogic";

/**
 * Partes de `constantSum` (ver `slotCatalog.ts`).
 *
 * `root` es el `<fieldset>`; `rows` la lista de opciones y `row` cada una, con su `label` y su
 * `control` (la celda del campo numérico, que es un `KapiInput` con sus propias partes). `footer` es
 * la línea de la suma, con su `icon` de estado.
 */
export const CONSTANT_SUM_SLOTS = defineSlots("constantSum", {
  root: "kapi-constantsum",
  rows: "kapi-constantsum__rows",
  row: "kapi-constantsum__row",
  label: "kapi-constantsum__label",
  control: "kapi-constantsum__control",
  footer: "kapi-constantsum__footer",
  icon: "kapi-constantsum__icon"
} as const);
