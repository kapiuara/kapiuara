import { defineSlots } from "../slotsLogic";

/**
 * Partes de `scrollArea` (ver `slotCatalog.ts` para el contrato).
 *
 * `viewport` es la zona interior que de verdad scrollea (la que recibe el foco y la máscara de
 * fade), distinta de `root`, que es el contenedor posicionado donde se apoyan las zonas de borde.
 *
 * `edge` es UNA parte dibujada dos veces (inicio y fin): son la misma zona de click con el mismo
 * estilo, y los modificadores `--start`/`--end` —que son los que las ubican— siguen estando para
 * separarlas (`[data-slot="scrollArea-edge"].kapi-scroll-area__edge--end`).
 */
export const SCROLL_AREA_SLOTS = defineSlots("scrollArea", {
  root: "kapi-scroll-area",
  viewport: "kapi-scroll-area__viewport",
  edge: "kapi-scroll-area__edge"
} as const);
