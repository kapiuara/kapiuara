import { defineSlots } from "../slotsLogic";

/**
 * Partes de `panelItem` (ver `slotCatalog.ts` para el contrato).
 *
 * `lead` existe aparte de `icon` y `label` porque sólo aparece CON ícono: es la fila que alinea el
 * ícono con el texto. Sin ícono el texto es hijo directo del ítem y no hay nada que alinear.
 *
 * El bloque `kapi-ctxitem` lo comparten tres dueños públicos (`KapiPanelItem`,
 * `KapiContextSections` y `KapiPanelGroup`), y cada uno tiene tabla propia: las partes que reusan
 * llevan el mismo valor de clase bajo su propio `data-slot`, como `offcanvas-head` y
 * `splitModal-head` con las clases de `kapi-modal__*`.
 *
 * Con el panel plegado en modo mini el ítem NO lo dibuja este componente: lo dibuja
 * `KapiMiniNavItem`, que es público y tiene sus propias partes (`data-slot="miniNavItem-*"`). Por
 * eso acá no hay partes del ítem mini: `data-slot` dice qué componente dibujó el elemento, y en
 * mini no es éste. `className` sí llega a los dos (se lo pasa tal cual).
 */
export const PANEL_ITEM_SLOTS = defineSlots("panelItem", {
  root: "kapi-ctxitem",
  lead: "kapi-ctxitem__lead",
  icon: "kapi-ctxitem__icon",
  label: "kapi-ctxitem__label"
} as const);
