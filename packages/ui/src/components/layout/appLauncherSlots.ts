import { defineSlots } from "../slotsLogic";

/**
 * Partes de `appLauncher` (ver `slotCatalog.ts` para el contrato).
 *
 * `root` es el botón de grilla; `panel` es el contenido del popover (la superficie flotante es un
 * `KapiPopover`, que pone el borde, la sombra y la posición). Son dos árboles distintos: el panel
 * sale por portal, fuera del botón. `dot` es la marca de «no disponible» de un tile.
 */
export const APP_LAUNCHER_SLOTS = defineSlots("appLauncher", {
  root: "kapi-launcher",
  panel: "kapi-launcher__panel",
  heading: "kapi-launcher__heading",
  grid: "kapi-launcher__grid",
  tile: "kapi-launcher__tile",
  icon: "kapi-launcher__icon",
  initial: "kapi-launcher__initial",
  label: "kapi-launcher__label",
  dot: "kapi-launcher__dot"
} as const);
