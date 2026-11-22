import { defineSlots } from "../slotsLogic";

/** Partes de `toc` (ver `slotCatalog.ts` para el contrato). Vive junto al componente. */
export const TOC_SLOTS = defineSlots("toc", {
  root: null,
  heading: "kapi-toc__heading",
  list: "kapi-toc__list",
  item: "kapi-toc__item",
  link: "kapi-toc__link"
} as const);

/* Las partes en `null` no tienen clase propia: son estructura sin estilo que retocar. Entran al
   catálogo igual para que el consumidor las pueda apuntar por `data-slot`. */
