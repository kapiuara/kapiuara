import { defineSlots } from "../slotsLogic";

/**
 * Partes de `searchChip` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * `root: null`: la caja la arma `searchChipClasses` (`kapi-filterchip kapi-searchchip`, más `is-disabled`
 * y `className`), función pura y exportada. Comparte `kapi-filterchip` con la variante chip de `KapiSelect`,
 * pero cada uno emite su propio `data-slot`. `className`/`style` van a la caja, no al `<input>`.
 *
 * `clear` es el botón de vaciar y sólo existe cuando hay texto.
 */
export const SEARCH_CHIP_SLOTS = defineSlots("searchChip", {
  root: null,
  icon: "kapi-searchchip__icon",
  input: "kapi-searchchip__input",
  clear: "kapi-searchchip__clear"
} as const);
