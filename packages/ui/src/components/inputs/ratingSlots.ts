import { defineSlots } from "../slotsLogic";

/**
 * Partes de `rating` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root: null`: la clase base (`kapi-rating`) y sus modificadores (tamaño, `--interactive`, `--disabled`,
 * `--readonly`) los arma `ratingClasses`, función pura y exportada.
 *
 * `star` es cada estrella (una por unidad de `max`). `base` es el contorno (siempre) y `fill` el relleno,
 * que sólo existe en las estrellas llenas o a medias.
 */
export const RATING_SLOTS = defineSlots("rating", {
  root: null,
  star: "kapi-rating__star",
  base: "kapi-rating__base",
  fill: "kapi-rating__fill"
} as const);
