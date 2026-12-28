import { defineSlots } from "../slotsLogic";

/** Partes de `rail` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const RAIL_SLOTS = defineSlots("rail", {
  root: "kapi-rail",
  brand: "kapi-rail__brand",
  start: "kapi-rail__start",
  scroll: "kapi-rail__scroll",
  indicator: "kapi-rail__indicator",
  item: "kapi-rail__item",
  label: "kapi-rail__label",
  separator: "kapi-rail__sep",
  end: "kapi-rail__end",
  footer: "kapi-rail__footer"
} as const);
