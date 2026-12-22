import { defineSlots } from "../slotsLogic";

/**
 * Partes de `choiceList` (ver `slotCatalog.ts`).
 *
 * `root` es el `<fieldset>`; `options` la grilla de tarjetas y `option` cada celda (la tarjeta es un
 * `KapiCheckCard`, con sus propias partes). `media` envuelve la imagen de una opción, `other` el campo
 * de texto de «Otro» y `hint` la línea que dice el máximo.
 */
export const CHOICE_LIST_SLOTS = defineSlots("choiceList", {
  root: "kapi-choicelist",
  options: "kapi-choicelist__options",
  option: "kapi-choicelist__option",
  media: "kapi-choicelist__media",
  other: "kapi-choicelist__other",
  hint: "kapi-choicelist__hint"
} as const);
