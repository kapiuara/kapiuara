import { defineSlots } from "../slotsLogic";

/** Partes de `diff` (ver `slotCatalog.ts` para el contrato). Vive junto al componente. */
export const DIFF_SLOTS = defineSlots("diff", {
  root: "kapi-diff",
  bar: "kapi-diff__bar",
  empty: "kapi-diff__empty",
  body: "kapi-diff__body",
  hunk: null,
  skip: "kapi-diff__skip",
  row: "kapi-diff__row",
  cell: "kapi-diff__cell",
  number: "kapi-diff__num",
  sign: "kapi-diff__sign",
  text: "kapi-diff__text"
} as const);

/* Las partes en `null` no tienen clase propia: son estructura sin estilo que retocar. Entran al
   catálogo igual para que el consumidor las pueda apuntar por `data-slot`. */
