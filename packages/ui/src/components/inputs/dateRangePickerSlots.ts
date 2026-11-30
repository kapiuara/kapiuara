import { defineSlots } from "../slotsLogic";

/**
 * Partes de `dateRangePicker` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para que su CSS lo siga.
 *
 * Las clases `kapi-dp__*` las comparten `KapiCalendar` y `KapiDatePicker`: ver `calendarSlots.ts`. Acá llevan
 * el mismo valor bajo el nombre `dateRangePicker`, y los días del tramo suman `--sel`, `--start`, `--end`,
 * `--single` o `--between` como modificadores de `day`.
 *
 * `root` suma `kapi-dp--range` (y `--chip`/`--readonly` según corresponda). El pie (`foot`) lleva el enlace
 * `clear` y el aviso `hint` (qué falta elegir). `open` es la fila de «dejar abierto» y sólo existe con UN
 * día elegido: `openEnd` y `openStart` son sus dos botones, que comparten la clase `kapi-dp__link` con `clear`.
 */
export const DATE_RANGE_PICKER_SLOTS = defineSlots("dateRangePicker", {
  root: "kapi-dp",
  field: "kapi-dp__field",
  label: "kapi-dp__label",
  input: "kapi-dp__input",
  toggle: "kapi-dp__toggle",
  pop: "kapi-dp__pop",
  calendar: "kapi-dp__cal",
  head: "kapi-dp__head",
  prevMonth: "kapi-dp__nav",
  title: "kapi-dp__title",
  nextMonth: "kapi-dp__nav",
  grid: "kapi-dp__grid",
  row: "kapi-dp__row",
  weekday: "kapi-dp__wd",
  day: "kapi-dp__day",
  foot: "kapi-dp__foot",
  clear: "kapi-dp__link",
  hint: "kapi-dp__hint",
  open: "kapi-dp__open",
  openEnd: "kapi-dp__link",
  openStart: "kapi-dp__link"
} as const);
