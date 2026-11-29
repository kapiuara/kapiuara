import { defineSlots } from "../slotsLogic";

/**
 * Partes de `miniNavItem` (ver `slotCatalog.ts` para el contrato).
 *
 * `root` lleva la clase base del ítem del panel (`kapi-ctxitem`), la misma que `panelItem.root`:
 * el ítem mini es el MISMO ítem dibujado chico (la suman los modificadores `--mini`, `--on` y
 * `--link`). Es el precedente de `offcanvas-head` / `splitModal-head`: misma clase, `data-slot`
 * propio, porque el elemento lo dibuja este componente y no el otro.
 *
 * `icon` es el recuadro del ícono y `initial` la píldora con la inicial, que es lo que se ve
 * cuando el ítem no tiene ícono: son dos dibujos distintos, no el mismo movido.
 *
 * `kapi-ctxitem__sr` no es parte: es la etiqueta sólo para lectores de pantalla (acá es el nombre
 * accesible del ítem, que visualmente lo reemplaza el ícono), igual que `kapi-rail__sr`.
 */
export const MINI_NAV_ITEM_SLOTS = defineSlots("miniNavItem", {
  root: "kapi-ctxitem",
  icon: "kapi-ctxitem__miniicon",
  initial: "kapi-ctxitem__initial"
} as const);
