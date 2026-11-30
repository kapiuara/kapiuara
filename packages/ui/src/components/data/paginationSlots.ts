import { defineSlots } from "../slotsLogic";

/**
 * Partes de `pagination` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que
 * su CSS lo siga.
 *
 * UNA SOLA TABLA PARA LOS DOS PIES. El marcado lo dibuja un único renderer compartido
 * (`KapiPaginationFooter`, interno) y lo montan dos dueños públicos: `KapiPagination`, que ES ese
 * pie, y `KapiTable`, que lo embute abajo de la tabla. Acá no aplica el precedente de "tabla propia
 * por dueño" de `offcanvas`/`splitModal`: partirlo en dos le daría DOS nombres al mismo marcado, y
 * quien quiera pintar los botones de paginar tendría que escribir dos selectores. El nombre que
 * queda es el del componente público cuyo marcado completo es éste.
 *
 * Lo que eso cuesta, escrito: `classNames` entra sólo por `KapiPagination`. Dentro de un
 * `KapiTable` las partes se alcanzan por `[data-slot="pagination-button"]` y por la clase, que son
 * las otras dos caras del contrato, pero no por `classNames` —el de la tabla tiene sus propias
 * claves—. La raíz sí es `table.pagination` ahí, porque es la tabla la que la monta: el pie pone su
 * `{...slot(…, "root", …)}` ANTES de `{...rest}` para que gane el `data-slot` del contenedor, la
 * excepción deliberada que la cabecera de `slotCatalog.ts` documenta para `KapiViewport`.
 *
 * `root` lleva `kapi-tablefoot`, la misma clase que `table.pagination`: es el mismo elemento visto
 * por sus dos dueños, igual que `contextSlot.panel` y `contextPanel.root` sobre `kapi-ctxpanel`.
 *
 * El selector de filas por página NO es una parte: lo dibuja un `KapiSelect`, que tiene `data-slot`
 * propio y no reenvía el de afuera. `pageSize` es la caja que lo envuelve con su etiqueta.
 */
export const PAGINATION_SLOTS = defineSlots("pagination", {
  root: "kapi-tablefoot",
  left: "kapi-tablefoot__l",
  pageSize: "kapi-tablefoot__size",
  right: "kapi-tablefoot__r",
  button: "kapi-tablefoot__btn",
  page: "kapi-tablefoot__page",
  pages: "kapi-tablefoot__pages",
  gap: "kapi-tablefoot__gap"
} as const);
