import { defineSlots } from "../slotsLogic";

/** Partes de `authLayout` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const AUTH_LAYOUT_SLOTS = defineSlots("authLayout", {
  root: "kapi-auth",
  band: "kapi-auth__band",
  brand: "kapi-auth__brand",
  aside: "kapi-auth__aside",
  main: "kapi-auth__main",
  form: "kapi-auth__form",
  footer: "kapi-auth__footer"
} as const);
