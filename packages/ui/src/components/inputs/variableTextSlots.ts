import { defineSlots } from "../slotsLogic";

/**
 * Partes de `variableText` (ver `slotCatalog.ts`).
 *
 * `box` es la caja con el borde. Adentro, `marks` es la copia del texto que pinta las fichas (`chip`)
 * detrás del campo nativo (`control`), con sus mismas medidas; `bar` lleva el botón de insertar. Bajo la
 * caja van `used` (las variables en uso, por su rótulo) y `unknown`. En la lista: `search`, `list`,
 * `groupLabel`, `option` (con `optionLabel`, `optionName`, `optionExample` y `optionRequired`) y `empty`.
 */
export const VARIABLE_TEXT_SLOTS = defineSlots("variableText", {
  root: "kapi-vartext",
  box: "kapi-vartext__box",
  field: "kapi-vartext__field",
  marks: "kapi-vartext__marks",
  chip: "kapi-vartext__chip",
  control: "kapi-vartext__control",
  bar: "kapi-vartext__bar",
  used: "kapi-vartext__used",
  unknown: "kapi-vartext__unknown",
  menu: "kapi-vartext__menu",
  search: "kapi-vartext__search",
  list: "kapi-vartext__list",
  groupLabel: "kapi-vartext__grouplabel",
  option: "kapi-vartext__option",
  optionLabel: "kapi-vartext__optlabel",
  optionName: "kapi-vartext__optname",
  optionExample: "kapi-vartext__optexample",
  optionRequired: "kapi-vartext__optreq",
  empty: "kapi-vartext__empty"
} as const);
