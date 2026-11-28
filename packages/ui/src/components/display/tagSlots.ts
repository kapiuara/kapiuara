import { defineSlots } from "../slotsLogic";

/**
 * Partes de `tag` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS
 * lo siga.
 *
 * `root: null`: la clase base y sus modificadores (tono o familia, tamaño, `--removable`) los arma
 * `tagClasses` (`tagLogic.ts`), que es la que sabe si el tono es de la librería o una familia de la
 * app; el componente se la pasa a `slot()` como clase extra. El caso de `progress`.
 */
export const TAG_SLOTS = defineSlots("tag", {
  root: null,
  icon: "kapi-tag__icon",
  text: "kapi-tag__text",
  remove: "kapi-tag__remove"
} as const);
