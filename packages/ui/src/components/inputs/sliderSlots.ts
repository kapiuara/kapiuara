import { defineSlots } from "../slotsLogic";

/**
 * Partes de `slider` (ver `slotCatalog.ts`).
 *
 * Sin `root`: la clase del contenedor la arma `sliderClasses` según color y estado, y además la
 * `className` del consumidor va al `<input type="range">` (el contenedor toma `fieldClassName`).
 *
 * `input` es el rango nativo: la pista y el pulgar son pseudo-elementos suyos, así que se retocan
 * desde ahí.
 */
export const SLIDER_SLOTS = defineSlots("slider", {
  head: "kapi-slider__head",
  value: "kapi-slider__value",
  input: "kapi-slider__input"
} as const);
