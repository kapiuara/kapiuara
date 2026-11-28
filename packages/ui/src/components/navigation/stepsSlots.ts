import { defineSlots } from "../slotsLogic";

/**
 * Partes de `steps` (ver `slotCatalog.ts`).
 *
 * Sin `root`: el `<ol>` lleva la clase que arma la receta según orientación y tamaño, no una clase
 * fija que se pueda declarar. `className` sigue llegando ahí.
 *
 * `marker` es el número o el ícono del estado y `label` el texto: el marcador es lo que la gente
 * retoca para que un circuito se parezca al suyo, y hacerlo no tiene por qué tocar la tipografía.
 */
export const STEPS_SLOTS = defineSlots("steps", {
  item: "kapi-steps__item",
  button: "kapi-steps__btn",
  head: "kapi-steps__head",
  marker: "kapi-steps__marker",
  body: "kapi-steps__body",
  label: "kapi-steps__label",
  description: "kapi-steps__desc"
} as const);
