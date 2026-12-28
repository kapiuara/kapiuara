import { defineSlots } from "../slotsLogic";

/**
 * Partes de `facetedSearch` (ver `slotCatalog.ts`).
 *
 * `date` es el hueco donde el componente monta un `KapiDatePicker` / `KapiDateRangePicker` cuando la
 * faceta pendiente es de fecha; `facet`, `option`, `count` y `hint` son las cuatro formas de fila
 * que el menú puede dibujar.
 *
 * El desplegable (`kapi-facets__menu`) NO es una parte: lo dibuja un `KapiPopover`, que no reenvía
 * `data-*`. `status` es el aviso que ocupa el lugar de las opciones: cargando, error o sin opciones.
 */
export const FACETED_SEARCH_SLOTS = defineSlots("facetedSearch", {
  root: "kapi-facets",
  icon: "kapi-facets__icon",
  date: "kapi-facets__date",
  input: "kapi-facets__input",
  clear: "kapi-facets__clear",
  option: "kapi-facets__opt",
  count: "kapi-facets__count",
  facet: "kapi-facets__facet",
  hint: "kapi-facets__hint",
  status: "kapi-facets__empty"
} as const);
