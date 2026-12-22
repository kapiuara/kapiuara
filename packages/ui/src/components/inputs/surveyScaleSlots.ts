import { defineSlots } from "../slotsLogic";

/**
 * Partes de `scale` (`KapiScale`, ver `slotCatalog.ts`).
 *
 * `root` es el `radiogroup`; `list` la fila (o la lista vertical, en angosto) de puntos. Cada `point`
 * es un `<label>` con su `input` de radio nativo (invisible, encima del punto) y su `mark`, la caja
 * que se ve y que se pinta con el primario al elegirla. `text` es el rótulo de cada punto (escala
 * de acuerdo); `ends` la fila de los rótulos de los extremos, con `start` y `end`.
 */
export const SURVEY_SCALE_SLOTS = defineSlots("scale", {
  root: "kapi-scale",
  list: "kapi-scale__list",
  point: "kapi-scale__point",
  input: "kapi-scale__input",
  mark: "kapi-scale__mark",
  text: "kapi-scale__text",
  ends: "kapi-scale__ends",
  start: "kapi-scale__start",
  end: "kapi-scale__end"
} as const);
