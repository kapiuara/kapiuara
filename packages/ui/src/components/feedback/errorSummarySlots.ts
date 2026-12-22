import { defineSlots } from "../slotsLogic";

/** Partes de `errorSummary` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const ERROR_SUMMARY_SLOTS = defineSlots("errorSummary", {
  root: "kapi-error-summary",
  title: "kapi-error-summary__title",
  count: "kapi-error-summary__count",
  list: "kapi-error-summary__list",
  item: "kapi-error-summary__item",
  link: "kapi-error-summary__link",
  label: "kapi-error-summary__label",
  message: "kapi-error-summary__msg"
} as const);
