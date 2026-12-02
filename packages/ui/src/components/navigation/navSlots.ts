import { defineSlots } from "../slotsLogic";

/**
 * Partes de `nav` (ver `slotCatalog.ts`).
 *
 * `indicator` es la barra (`underline`) o la píldora (`pills`) que se desliza hasta el enlace activo;
 * la ubica JS por ref, así que su posición no se retoca desde CSS, pero su color, su grosor y su
 * radio sí. Con `variant="tabs"` no se dibuja.
 */
export const NAV_SLOTS = defineSlots("nav", {
  root: "kapi-nav",
  list: "kapi-nav__list",
  item: "kapi-nav__item",
  link: "kapi-nav__link",
  indicator: "kapi-nav__indicator"
} as const);
