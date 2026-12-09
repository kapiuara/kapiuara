import { defineSlots } from "../slotsLogic";

/** Partes de `authLayout` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const AUTH_LAYOUT_SLOTS = defineSlots("authLayout", {
  root: "kapi-auth",
  band: "kapi-auth__band",
  top: "kapi-auth__top",
  brand: "kapi-auth__brand",
  actions: "kapi-auth__actions",
  copy: "kapi-auth__copy",
  eyebrow: "kapi-auth__eyebrow",
  headline: "kapi-auth__headline",
  lead: "kapi-auth__lead",
  aside: "kapi-auth__aside",
  main: "kapi-auth__main",
  form: "kapi-auth__form",
  intro: "kapi-auth__intro",
  title: "kapi-auth__title",
  subtitle: "kapi-auth__subtitle",
  footer: "kapi-auth__footer"
} as const);
