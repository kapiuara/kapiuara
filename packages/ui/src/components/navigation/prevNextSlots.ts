import { defineSlots } from "../slotsLogic";

/**
 * Partes de `prevNext` (ver `slotCatalog.ts` para el contrato). Vive junto al componente.
 *
 * `link` es cada enlace (anterior y siguiente; el siguiente suma `kapi-prevnext__link--next`),
 * `caption` el rótulo chico con la flecha («Anterior») y `title` el título de la página vecina.
 */
export const PREV_NEXT_SLOTS = defineSlots("prevNext", {
  root: "kapi-prevnext",
  link: "kapi-prevnext__link",
  caption: "kapi-prevnext__caption",
  title: "kapi-prevnext__title"
} as const);
