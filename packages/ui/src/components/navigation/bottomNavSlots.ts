import { defineSlots } from "../slotsLogic";

/**
 * Partes de `bottomNav` (ver `slotCatalog.ts` para el contrato). `link` es el accionable de cada
 * destino (`<a>`, el `<Link>` de `render` o un `<button>`); `icon` y `label` van adentro, el ícono
 * arriba y la etiqueta abajo. El aviso lo dibuja `KapiNavBadge`, con sus propias clases.
 */
export const BOTTOM_NAV_SLOTS = defineSlots("bottomNav", {
  root: "kapi-bottomnav",
  list: "kapi-bottomnav__list",
  item: "kapi-bottomnav__item",
  link: "kapi-bottomnav__link",
  icon: "kapi-bottomnav__icon",
  label: "kapi-bottomnav__label"
} as const);
