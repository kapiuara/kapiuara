import { defineSlots } from "../slotsLogic";

/**
 * Partes de `dateRangePicker` (ver `slotCatalog.ts` para el contrato, y `calendarSlots.ts` para por
 * qué el bloque `kapi-dp` tiene una tabla por dueño en vez de una sola).
 *
 * `root` es la clase plana del bloque (`.kapi-dp`); sus modificadores (`--range`, que este
 * componente emite siempre, `--chip` y `--readonly`) los sigue sumando el componente.
 *
 * Partes propias del rango: `hint` es la pista viva del pie («Elegí la fecha de inicio»), y
 * `openEnded` la fila de los dos botones de punta abierta, que sólo existe con un único día elegido.
 * No tiene columnas de hora: el rango es de fechas.
 */
export const DATE_RANGE_PICKER_SLOTS = defineSlots("dateRangePicker", {
  root: "kapi-dp",
  field: "kapi-dp__field",
  label: "kapi-dp__label",
  input: "kapi-dp__input",
  toggle: "kapi-dp__toggle",
  reason: "kapi-dp__reason",
  popover: "kapi-dp__pop",
  calendar: "kapi-dp__cal",
  header: "kapi-dp__head",
  nav: "kapi-dp__nav",
  title: "kapi-dp__title",
  grid: "kapi-dp__grid",
  weekday: "kapi-dp__wd",
  day: "kapi-dp__day",
  footer: "kapi-dp__foot",
  link: "kapi-dp__link",
  hint: "kapi-dp__hint",
  openEnded: "kapi-dp__open"
} as const);
