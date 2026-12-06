import { defineSlots } from "../slotsLogic";

/**
 * Partes de `badge` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su
 * CSS lo siga.
 *
 * `root: null`: la clase base y sus modificadores (tono o familia, `--solid`, tamaño) los arma
 * `badgeClasses`, que es la que sabe si el tono es de la librería o una familia de la app; el
 * componente se la pasa a `slot()` como clase extra. El caso de `progress`.
 */
export const BADGE_SLOTS = defineSlots("badge", {
  root: null,
  dot: "kapi-badge__dot",
  icon: "kapi-badge__icon"
} as const);
