import { defineSlots } from "../slotsLogic";

/** Partes de `shortcutsHelp` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const SHORTCUTS_HELP_SLOTS = defineSlots("shortcutsHelp", {
  group: "kapi-shortcuts__group",
  groupTitle: "kapi-shortcuts__title",
  list: "kapi-shortcuts__list",
  row: "kapi-shortcuts__row",
  keys: "kapi-shortcuts__keys",
  description: "kapi-shortcuts__what"
} as const);
