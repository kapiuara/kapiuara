import { defineSlots } from "../slotsLogic";

/**
 * Partes de `accordion` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `heading` es el `<h3>` que envuelve al botón y `trigger` el botón: el nivel del encabezado es lo que
 * le da estructura a la página, así que retocarlo es otra cosa que retocar el control.
 *
 * `region` es el panel con `role="region"` y `content` el relleno con su padding: entre los dos está
 * `clip`, que no es una parte (ver `NOT_A_SLOT`). El título tampoco: ningún CSS del paquete lo
 * estiliza, hereda del botón.
 */
export const ACCORDION_SLOTS = defineSlots("accordion", {
  root: "kapi-accordion",
  item: "kapi-accordion__item",
  heading: "kapi-accordion__heading",
  trigger: "kapi-accordion__trigger",
  chevron: "kapi-accordion__chevron",
  region: "kapi-accordion__region",
  content: "kapi-accordion__content"
} as const);
