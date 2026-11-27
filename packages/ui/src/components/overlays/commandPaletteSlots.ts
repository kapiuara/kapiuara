import { defineSlots } from "../slotsLogic";

/**
 * Partes de `commandPalette` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * La raíz es el `<dialog>` `.kapi-cmdk` (la tarjeta de la paleta). `item` lleva además `--active` y
 * `--disabled` como modificadores de estado, que no son partes.
 */
export const COMMAND_PALETTE_SLOTS = defineSlots("commandPalette", {
  root: "kapi-cmdk",
  search: "kapi-cmdk__search",
  searchIcon: "kapi-cmdk__search-icon",
  input: "kapi-cmdk__input",
  list: "kapi-cmdk__list",
  group: "kapi-cmdk__group",
  groupLabel: "kapi-cmdk__group-label",
  item: "kapi-cmdk__item",
  icon: "kapi-cmdk__icon",
  label: "kapi-cmdk__label",
  trailing: "kapi-cmdk__trailing",
  empty: "kapi-cmdk__empty",
  footer: "kapi-cmdk__foot"
} as const);
