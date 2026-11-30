import { defineSlots } from "../slotsLogic";

/**
 * Partes de `checklist` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `search` es el `KapiInput` del buscador propio: el componente lo nombra como parte suya pasándole
 * `{...slot(SLOTS, "search", classNames)}` (la clase y el `data-slot="checklist-search"`), y `KapiInput`
 * deja ganar ese `data-slot` en su elemento raíz. Por eso ese elemento ya no dice `input`, sino
 * `checklist-search`. El resto del `KapiInput` interno (sus íconos, el botón de limpiar) sigue con
 * sus propios `data-slot`, y `classNames` de la lista no llega a ellos.
 *
 * `search: null`: la clase `.kapi-checklist__search` no la estiliza NINGÚN CSS del paquete (el buscador es un
 * `KapiInput` y toma su aspecto de `.kapi-inputbox`). Se sigue emitiendo, sumada desde el componente, por si una
 * app la apunta desde afuera; la parte es `search` y se retoca por ahí.
 *
 * `bulk` es la fila de «Marcar todo» / «Desmarcar todo» y `bulkButton`, cada uno de sus dos botones: no llevan
 * clase propia (`.kapi-checklist__bulk button` los estiliza por descendiente), así que la parte es `null`.
 * `box` es la casilla de cada opción y `text` el bloque con `name` (el rótulo) y `description`.
 */
export const CHECKLIST_SLOTS = defineSlots("checklist", {
  root: "kapi-checklist",
  label: "kapi-checklist__label",
  search: null,
  bulk: "kapi-checklist__bulk",
  bulkButton: null,
  list: "kapi-checklist__list",
  option: "kapi-checklist__option",
  box: "kapi-checklist__box",
  text: "kapi-checklist__text",
  name: "kapi-checklist__name",
  description: "kapi-checklist__desc",
  empty: "kapi-checklist__empty"
} as const);
