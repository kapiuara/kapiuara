import { defineSlots } from "../slotsLogic";

/**
 * Partes de `tagInput` (ver `slotCatalog.ts`).
 *
 * Sin `root`: la clase raíz la arma `tagInputClasses` según tamaño y estado. `className` sigue
 * llegando ahí igual.
 *
 * `box` es la caja con borde que agrupa las etiquetas y el campo; `error` queda FUERA de ella,
 * porque es el mensaje de rechazo y no parte del control.
 */
export const TAG_INPUT_SLOTS = defineSlots("tagInput", {
  box: "kapi-taginput__box",
  tags: "kapi-taginput__tags",
  item: "kapi-taginput__item",
  input: "kapi-taginput__input",
  error: "kapi-taginput__error"
} as const);
