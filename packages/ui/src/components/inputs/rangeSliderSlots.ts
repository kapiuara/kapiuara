import { defineSlots } from "../slotsLogic";

/**
 * Partes de `rangeSlider` (ver `slotCatalog.ts`). Comparte con `slider` todo lo que se dibuja igual.
 *
 * Sin `root`, como `slider`: la clase del contenedor se arma según color y estado, y toma la `className`.
 * `track` es la pista, que es también lo que se toca; `input` son los dos rangos nativos (uno por pulgar).
 */
export const RANGE_SLIDER_SLOTS = defineSlots("rangeSlider", {
  head: "kapi-slider__head",
  label: "kapi-slider__label",
  value: "kapi-slider__value",
  track: "kapi-slider__range",
  input: "kapi-slider__input",
  marks: "kapi-slider__marks",
  mark: "kapi-slider__mark",
  ends: "kapi-slider__ends",
  end: "kapi-slider__end"
} as const);
