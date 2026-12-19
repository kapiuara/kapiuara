import { defineSlots } from "../slotsLogic";

/** Partes de `pivot` (ver `slotCatalog.ts`). `chip` y `panel` son cada campo elegido y lo que abre. */
export const PIVOT_SLOTS = defineSlots("pivot", {
  root: "kapi-pivot",
  fields: "kapi-pivot__fields",
  field: "kapi-pivot__field",
  zones: "kapi-pivot__zones",
  zone: "kapi-pivot__zone",
  chip: null,
  panel: null,
  toolbar: "kapi-pivot__toolbar",
  scroll: "kapi-pivot__scroll",
  table: "kapi-pivot__table",
  empty: "kapi-pivot__empty"
} as const);
