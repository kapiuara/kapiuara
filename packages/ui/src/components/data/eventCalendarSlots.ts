import { defineSlots } from "../slotsLogic";

/**
 * Partes de `eventCalendar` (ver `slotCatalog.ts` para el contrato). Vive junto al componente para
 * que su CSS lo siga.
 *
 * Dueño único: todo el marcado lo dibuja `KapiEventCalendar.tsx`, así que no hay nada que enhebrar.
 *
 * **Las tres vistas declaran partes distintas, no la misma movida de lugar.** El mes es una grilla
 * (`grid`/`row`/`weekday`/`day`), la lista es un `<ul>` (`list`/`listItem`/`listDate`) y el año son
 * doce mini-meses (`year`/`mini`/`miniTitle`/`miniGrid`/`miniDay`): son tres dibujos, igual que las
 * partes por orientación de `wizard`.
 *
 * `event` sí es compartida por el mes, la lista y el popover —es el mismo componente interno
 * `Evento`, con los modificadores `--list` y `--sigue`—, y lo mismo sus hijos `eventDot`,
 * `eventTitle`, `eventRange` y `eventDetail`: una parte por cada vista obligaría a escribir lo
 * mismo tres veces para pintar un evento.
 *
 * `eventDot` lleva la clase `kapi-evcal__dot` (no `kapi-evcal__ev-dot`): el nombre de la parte dice
 * dónde vive, la clase es la que ya tenía y no se toca.
 *
 * El selector de vista NO es una parte: lo dibuja un `KapiSegmented`, que ya pone su propio
 * `data-slot`, y un elemento lleva un solo `data-slot`.
 */
export const EVENT_CALENDAR_SLOTS = defineSlots("eventCalendar", {
  root: "kapi-evcal",
  head: "kapi-evcal__head",
  nav: "kapi-evcal__nav",
  title: "kapi-evcal__title",
  grid: "kapi-evcal__grid",
  row: "kapi-evcal__row",
  weekday: "kapi-evcal__wd",
  day: "kapi-evcal__day",
  dayNumber: "kapi-evcal__daynum",
  event: "kapi-evcal__ev",
  eventDot: "kapi-evcal__dot",
  eventTitle: "kapi-evcal__ev-title",
  eventRange: "kapi-evcal__ev-range",
  eventDetail: "kapi-evcal__ev-detail",
  more: "kapi-evcal__more",
  empty: "kapi-evcal__empty",
  list: "kapi-evcal__list",
  listItem: "kapi-evcal__li",
  listDate: "kapi-evcal__li-date",
  year: "kapi-evcal__year",
  mini: "kapi-evcal__mini",
  miniTitle: "kapi-evcal__mini-title",
  miniGrid: "kapi-evcal__mini-grid",
  miniDay: "kapi-evcal__mini-day",
  popover: "kapi-evcal__pop",
  popoverTitle: "kapi-evcal__pop-title"
} as const);
