import { defineSlots } from "../slotsLogic";

/** Partes de `empty` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const EMPTY_SLOTS = defineSlots("empty", {
  root: "kapi-empty",
  icon: "kapi-empty__icon",
  title: "kapi-empty__title",
  description: "kapi-empty__desc",
  action: "kapi-empty__action"
} as const);
