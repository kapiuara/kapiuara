import { defineSlots } from "../slotsLogic";

/**
 * Partes de `menuButton` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root` es el `<span>` que envuelve al disparador. El menú desplegable (`.kapi-menubtn__menu`) NO es una
 * parte: lo dibuja `MenuList`, que sólo reenvía `className`/`style`/`id`/ARIA y no `data-*`, y sin
 * `data-slot` no sería direccionable (ver `NOT_A_SLOT` en `slotCoverage.test.ts`).
 *
 * `chevron: null`: la flecha se dibuja con la clase `kapi-menubtn__chevron`, pero NINGÚN CSS del paquete
 * la estiliza (la flecha hereda tamaño y color del botón). La clase se sigue emitiendo por si una app la
 * apunta desde afuera, y la parte queda direccionable por `data-slot` y por `classNames`.
 */
export const MENU_BUTTON_SLOTS = defineSlots("menuButton", {
  root: "kapi-menubtn",
  chevron: null
} as const);
