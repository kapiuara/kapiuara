import { defineSlots } from "../slotsLogic";

/** Partes de `codeBlock` (ver `slotCatalog.ts` para el contrato). Vive junto al componente. */
export const CODE_BLOCK_SLOTS = defineSlots("codeBlock", {
  root: "kapi-codeblock",
  bar: "kapi-codeblock__bar",
  title: "kapi-codeblock__title",
  copy: null,
  pre: "kapi-codeblock__pre",
  numbers: "kapi-codeblock__nums",
  code: "kapi-codeblock__code"
} as const);

/* Las partes en `null` no tienen clase propia: son estructura sin estilo que retocar. Entran al
   catálogo igual para que el consumidor las pueda apuntar por `data-slot`. */
