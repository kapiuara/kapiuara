import { defineSlots } from "../slotsLogic";

/** Partes de `pageheader` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const PAGEHEADER_SLOTS = defineSlots("pageheader", {
  root: "kapi-pageheader",
  back: "kapi-pageheader__back",
  leading: "kapi-pageheader__leading",
  main: "kapi-pageheader__main",
  breadcrumb: "kapi-pageheader__breadcrumb",
  titleRow: "kapi-pageheader__titlerow",
  title: "kapi-pageheader__title",
  subtitle: "kapi-pageheader__subtitle",
  meta: "kapi-pageheader__meta",
  actions: "kapi-pageheader__actions",
  overflow: "kapi-pageheader__overflow",
  overflowMenu: "kapi-pageheader__overflow-menu"
} as const);
