import { defineSlots } from "../slotsLogic";

/**
 * Partes de `rating` (ver `slotCatalog.ts`).
 *
 * Sin `root`: la clase raíz la arma `ratingClasses` según tamaño y estado, y el elemento cambia de
 * rol (`img` o `slider`) según sea interactivo. `className` sigue llegando ahí igual.
 *
 * `star` es la celda de una estrella, `base` la estrella vacía de fondo y `fill` el recorte que
 * muestra la parte llena (es lo que dibuja la media estrella). `hint` es el rótulo visible del valor
 * (sólo con `valueLabels`).
 */
export const RATING_SLOTS = defineSlots("rating", {
  star: "kapi-rating__star",
  base: "kapi-rating__base",
  fill: "kapi-rating__fill",
  hint: "kapi-rating__hint"
} as const);
