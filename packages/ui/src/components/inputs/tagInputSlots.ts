import { defineSlots } from "../slotsLogic";

/**
 * Partes de `tagInput` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root: null`: la base (`kapi-taginput`) y sus modificadores (tamaño, `--err`, `--disabled`, `--readonly`)
 * los arma `tagInputClasses`, función pura y exportada. `box` es la caja que lleva el borde y el foco;
 * `tags` la lista de etiquetas (sólo con valores) y `item`, cada `<li>`. La etiqueta de adentro es un
 * `KapiTag` y NO es parte de este componente (tiene las suyas). `error` es el mensaje de rechazo y sólo
 * existe cuando hay uno. Los `<input type="hidden">` de `name` no se ven.
 */
export const TAG_INPUT_SLOTS = defineSlots("tagInput", {
  root: null,
  box: "kapi-taginput__box",
  tags: "kapi-taginput__tags",
  item: "kapi-taginput__item",
  input: "kapi-taginput__input",
  error: "kapi-taginput__error"
} as const);
