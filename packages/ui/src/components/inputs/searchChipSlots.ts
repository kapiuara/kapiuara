import { defineSlots } from "../slotsLogic";

/**
 * Partes de `searchChip` (ver `slotCatalog.ts`).
 *
 * Sin `root`: la raíz lleva la clase del chip compartido (`.kapi-filterchip`), que es de otro
 * bloque y no de este componente. Mismo caso que `filterPill`. `className` sigue llegando ahí igual.
 */
export const SEARCH_CHIP_SLOTS = defineSlots("searchChip", {
  icon: "kapi-searchchip__icon",
  input: "kapi-searchchip__input",
  clear: "kapi-searchchip__clear"
} as const);
