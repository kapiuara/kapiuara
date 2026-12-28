import { defineSlots } from "../slotsLogic";

/** Partes de `conditionBuilder` (ver `slotCatalog.ts`). Cada condición es un `row`; `value` sólo está si lleva valor. */
export const CONDITION_BUILDER_SLOTS = defineSlots("conditionBuilder", {
  root: "kapi-conditions",
  row: "kapi-conditions__row",
  join: "kapi-conditions__join",
  column: "kapi-conditions__column",
  operator: "kapi-conditions__operator",
  value: "kapi-conditions__value",
  summary: "kapi-conditions__summary"
} as const);
