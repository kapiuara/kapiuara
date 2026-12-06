import { defineSlots } from "../slotsLogic";

/**
 * Partes de `appBar` (ver `slotCatalog.ts` para el contrato).
 *
 * `inner` es la fila que se centra al ancho de la columna (`maxWidth`); la raíz pinta el fondo y la
 * línea de abajo de borde a borde. `brand` es el logo con el título (un enlace con `brandHref` o
 * `brandRender`); `end` agrupa `actions` y `account` a la derecha.
 */
export const APP_BAR_SLOTS = defineSlots("appBar", {
  root: "kapi-appbar",
  inner: "kapi-appbar__inner",
  leading: "kapi-appbar__leading",
  brand: "kapi-appbar__brand",
  title: "kapi-appbar__title",
  shortTitle: "kapi-appbar__short",
  nav: "kapi-appbar__nav",
  search: "kapi-appbar__search",
  end: "kapi-appbar__end",
  actions: "kapi-appbar__actions",
  account: "kapi-appbar__account"
} as const);
