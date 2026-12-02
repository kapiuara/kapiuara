import { defineSlots } from "../slotsLogic";

/** Partes de `shell` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const SHELL_SLOTS = defineSlots("shell", {
  root: "kapi",
  content: "kapi-content"
} as const);
