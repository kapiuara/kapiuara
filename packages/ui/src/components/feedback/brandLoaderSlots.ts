import { defineSlots } from "../slotsLogic";

/** Partes de `brandLoader` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const BRAND_LOADER_SLOTS = defineSlots("brandLoader", {
  root: "kapi-brandloader",
  logo: "kapi-brandloader__logo"
} as const);
