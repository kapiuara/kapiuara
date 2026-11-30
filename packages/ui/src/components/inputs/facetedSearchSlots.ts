import { defineSlots } from "../slotsLogic";

/**
 * Partes de `facetedSearch` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root` es la región `role="search"`; `icon` es la lupa, `input` el combobox de texto y `clear` el botón
 * «Limpiar todo» (sólo con `onClearAll` y algún chip). `pending` es la etiqueta de la faceta a medio elegir y
 * `date` el contenedor del selector de fecha cuando la faceta es de fecha (el `KapiDatePicker` o
 * `KapiDateRangePicker` de adentro tienen sus propias partes). Los chips de los filtros activos son
 * `KapiTag` sin clase propia.
 *
 * El menú desplegable NO figura: su clase (`kapi-facets__menu`) la recibe `KapiPopover`, que no reenvía
 * `data-*`, así que no podría llevar `data-slot` (ver `NOT_A_SLOT` en `slotCoverage.test.ts`). Lo que sí
 * está adentro es parte de este componente: `empty` (el aviso de carga, de error o de sin resultados; el
 * de error suma `--err`), `option` (cada fila; la activa suma `--active`) y, dentro de ella, `count`,
 * `facet` (el nombre de la faceta) y `hint` (la pista «escribe un valor»).
 *
 * `pending: null`: la clase `.kapi-facets__pending` no la estiliza NINGÚN CSS del paquete (la etiqueta toma su
 * aspecto de `KapiTag`). Se sigue emitiendo, sumada desde el componente, por si una app la apunta.
 */
export const FACETED_SEARCH_SLOTS = defineSlots("facetedSearch", {
  root: "kapi-facets",
  icon: "kapi-facets__icon",
  pending: null,
  date: "kapi-facets__date",
  input: "kapi-facets__input",
  clear: "kapi-facets__clear",
  empty: "kapi-facets__empty",
  option: "kapi-facets__opt",
  count: "kapi-facets__count",
  facet: "kapi-facets__facet",
  hint: "kapi-facets__hint"
} as const);
