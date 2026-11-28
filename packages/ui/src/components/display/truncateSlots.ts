import { defineSlots } from "../slotsLogic";

/**
 * Partes de `truncate` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su
 * CSS lo siga.
 *
 * Son dos elementos a propósito (el contenedor mide el ancho disponible y el texto su `scrollWidth`:
 * ver el JSDoc del componente), así que son dos partes.
 *
 * El envoltorio del tooltip (`kapi-truncate__tip`) NO es una parte: lo dibuja `KapiTooltip`, que sólo
 * reenvía `className`/`style`/`id`, no `data-*`. Está en `NOT_A_SLOT` con el motivo.
 */
export const TRUNCATE_SLOTS = defineSlots("truncate", {
  root: "kapi-truncate",
  text: "kapi-truncate__text"
} as const);
