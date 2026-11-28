import { defineSlots } from "../slotsLogic";

/**
 * Partes de `descriptionList` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para
 * que su CSS lo siga.
 *
 * `root: null`: la clase base y el modificador `--inline` los arma `descriptionListClasses`; el
 * componente se la pasa a `slot()` como clase extra. El caso de `progress`.
 *
 * `item` es el `<div>` que agrupa el `<dt>` y el `<dd>` de un par: existe porque el `<dl>` es una
 * grilla de columnas y el par tiene que viajar junto.
 */
export const DESCRIPTION_LIST_SLOTS = defineSlots("descriptionList", {
  root: null,
  item: "kapi-dl__item",
  label: "kapi-dl__label",
  value: "kapi-dl__value"
} as const);
