import { defineSlots } from "../slotsLogic";

/**
 * Partes de `viewport` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root` es el marco; `stage` es la capa que recibe la transformación (traslación + escala) y aloja el
 * contenido; `controls` es la barra de botones de zoom. `is-pannable` es un estado de la raíz, no una parte.
 */
export const VIEWPORT_SLOTS = defineSlots("viewport", {
  root: "kapi-viewport",
  stage: "kapi-viewport__stage",
  controls: "kapi-viewport__controls"
} as const);
