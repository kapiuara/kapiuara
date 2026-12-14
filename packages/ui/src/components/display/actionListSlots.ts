import { defineSlots } from "../slotsLogic";

/**
 * Partes de `actionList` (ver `slotCatalog.ts` para el contrato).
 *
 * `group` es la `<section>` de cada grupo (con su `label` arriba y su `list`, la superficie con
 * borde); `row` es el botón de cada acción dentro de su `item` (`<li>`); `affordance` es el chevrón
 * del final, como en `accessCard`. `empty` sólo aparece con `searchable` cuando nada coincide.
 */
export const ACTION_LIST_SLOTS = defineSlots("actionList", {
  root: "kapi-actionlist",
  group: "kapi-actionlist__group",
  label: "kapi-actionlist__label",
  list: "kapi-actionlist__list",
  item: "kapi-actionlist__item",
  row: "kapi-actionlist__row",
  text: "kapi-actionlist__text",
  title: "kapi-actionlist__title",
  description: "kapi-actionlist__desc",
  tag: "kapi-actionlist__tag",
  affordance: "kapi-actionlist__go",
  empty: "kapi-actionlist__empty"
} as const);
