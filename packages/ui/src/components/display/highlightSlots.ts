import { defineSlots } from "../slotsLogic";

/** Partes de `highlight` (ver `slotCatalog.ts`). La marca es lo único retocable: el resto es texto. */
export const HIGHLIGHT_SLOTS = defineSlots("highlight", {
  root: null,
  hit: "kapi-highlight__hit"
} as const);

/* Las partes en `null` no tienen clase propia: son estructura sin estilo que retocar. Entran al
   catálogo igual para que el consumidor las pueda apuntar por `data-slot`. */
