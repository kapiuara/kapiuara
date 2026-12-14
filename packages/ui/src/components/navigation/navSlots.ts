import { defineSlots } from "../slotsLogic";

/**
 * Partes de `nav` (ver `slotCatalog.ts`).
 *
 * `indicator` es la barra (`underline`) o la píldora (`pills`) que se desliza hasta el enlace activo;
 * la ubica JS por ref, así que su posición no se retoca desde CSS, pero su color, su grosor y su
 * radio sí. Con `variant="tabs"` no se dibuja.
 *
 * Las de la forma agrupada (`groups`): `search` envuelve al buscador, `group` es cada grupo con su
 * `groupHead` (el botón que pliega, o el título fijo), `groupLabel`, `groupCount` y `groupChevron`
 * (estos dos, sólo con `collapsible`); `empty` es el aviso de que la búsqueda no dejó nada.
 */
export const NAV_SLOTS = defineSlots("nav", {
  root: "kapi-nav",
  list: "kapi-nav__list",
  item: "kapi-nav__item",
  link: "kapi-nav__link",
  indicator: "kapi-nav__indicator",
  search: "kapi-nav__search",
  group: "kapi-nav__group",
  groupHead: "kapi-nav__grouphead",
  groupLabel: "kapi-nav__grouplabel",
  groupCount: "kapi-nav__groupcount",
  groupChevron: "kapi-nav__groupchevron",
  empty: "kapi-nav__empty"
} as const);
