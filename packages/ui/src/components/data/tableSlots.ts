import { defineSlots } from "../slotsLogic";

/** Partes de `table` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const TABLE_SLOTS = defineSlots("table", {
  root: "kapi-table-shell",
  toolbar: "kapi-tabletools",
  scrollArea: null,
  table: "kapi-table2",
  datasetNotice: "kapi-table__dataset",
  pagination: "kapi-tablefoot"
} as const);
