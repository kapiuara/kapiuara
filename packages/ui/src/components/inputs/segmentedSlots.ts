import { defineSlots } from "../slotsLogic";

/**
 * Partes de `segmented` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `indicator` es la píldora que se desliza detrás del ítem elegido. Su geometría (`is-visible`,
 * `is-ready`) es la regla COMPARTIDA con rail, tabs y ctxlist, que vive en `styles/kapi.css` y la mueve
 * `useSlidingIndicator`: la parte conserva su clase, que es la que esa regla apunta. Retocarla desde
 * `classNames.indicator` pinta (fondo, radio, sombra) pero no debe tocar `left`/`width`/`transform`.
 *
 * `button` es cada opción (un `role="radio"`); `icon` y `count` son su ícono y su contador, y
 * existen según `variant` y `count`. El texto del ítem no lleva clase propia.
 */
export const SEGMENTED_SLOTS = defineSlots("segmented", {
  root: "kapi-seg",
  indicator: "kapi-seg__indicator",
  button: "kapi-seg__btn",
  icon: "kapi-seg__ico",
  count: "kapi-seg__n"
} as const);
