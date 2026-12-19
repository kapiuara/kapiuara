import { defineSlots } from "../slotsLogic";

/** Partes de `columnPicker` (ver `slotCatalog.ts`). `chip` y `panel` son cada columna elegida y su filtro. */
export const COLUMN_PICKER_SLOTS = defineSlots("columnPicker", {
  root: "kapi-colpicker",
  list: "kapi-colpicker__list",
  chip: null,
  panel: null,
  empty: "kapi-colpicker__empty"
} as const);
