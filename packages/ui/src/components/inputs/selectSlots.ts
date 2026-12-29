import { defineSlots } from "../slotsLogic";

/** Partes de `select` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga. */
export const SELECT_SLOTS = defineSlots("select", {
  // Sin clase: el chip (`variant="chip"`) usa `kapi-filterchip` y NO `kapisel`; la base la pone `selectClasses`.
  root: null,
  icon: "kapisel__icon",
  label: "kapisel__chiplabel",
  values: "kapisel__values",
  single: "kapisel__single",
  more: "kapisel__more",
  placeholder: "kapisel__placeholder",
  tag: "kapisel__chip",
  tagLabel: "kapisel__chip-label",
  tagRemove: "kapisel__chip-x",
  input: "kapisel__input",
  combo: "kapisel__combo",
  spinner: "kapisel__spinner",
  clear: "kapisel__clear",
  caret: "kapisel__caret",
  menu: "kapisel__menu",
  list: "kapisel__list",
  group: "kapisel__group",
  groupLabel: "kapisel__group-label",
  option: "kapisel__opt",
  check: "kapisel__check",
  status: "kapisel__status"
} as const);
