import { defineSlots } from "../slotsLogic";

/** Partes de `appFooter` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const APP_FOOTER_SLOTS = defineSlots("appFooter", {
  root: "kapi-appfooter",
  copyright: "kapi-appfooter__copyright",
  links: "kapi-appfooter__links",
  version: "kapi-appfooter__version"
} as const);
