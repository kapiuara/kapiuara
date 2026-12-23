import { defineSlots } from "../slotsLogic";

/**
 * Partes de `notificationBell` (ver `slotCatalog.ts` para el contrato).
 *
 * `root` es el botón de la campana y `panel` el popover portaleado: son dos árboles distintos
 * (el panel sale por `KapiOverlayPortal`, fuera del botón), así que no se alcanzan uno desde el
 * otro y cada uno es una parte.
 *
 * `title` es el encabezado del panel y `itemTitle` el de cada notificación: emiten
 * `data-slot="notificationBell-title"` y `…-item-title`.
 *
 * `link` es UNA parte dibujada dos veces, «Marcar todas como leídas» (en `head`) y «Ver todas» (en
 * `foot`): es el mismo botón de texto con el mismo estilo, y el contenedor ya las distingue
 * (`[data-slot="notificationBell-foot"] [data-slot="notificationBell-link"]`).
 *
 * `state` también es una sola parte para los dos avisos que ocupan el lugar de la lista (cargando y
 * vacío): comparten la clase y el lugar, y `role="status"` sólo lo lleva el de carga.
 *
 * `item` es siempre lo que se elige. Con motivo o acciones lo envuelve `row` (el `<li>`), donde
 * `extra` es su hermano, y `meta` es el renglón de `source` y `date`.
 */
export const NOTIFICATION_BELL_SLOTS = defineSlots("notificationBell", {
  root: "kapi-bell",
  badge: "kapi-bell__badge",
  panel: "kapi-bell__panel",
  head: "kapi-bell__head",
  title: "kapi-bell__title",
  link: "kapi-bell__link",
  state: "kapi-bell__state",
  list: "kapi-bell__list",
  item: "kapi-bell__item",
  icon: "kapi-bell__icon",
  body: "kapi-bell__body",
  itemTitle: "kapi-bell__itemtitle",
  description: "kapi-bell__desc",
  date: "kapi-bell__date",
  dot: "kapi-bell__dot",
  foot: "kapi-bell__foot",
  tabs: "kapi-bell__tabs",
  row: "kapi-bell__row",
  content: "kapi-bell__content",
  meta: "kapi-bell__meta",
  source: "kapi-bell__source",
  extra: "kapi-bell__extra",
  reason: "kapi-bell__reason",
  reasonLink: "kapi-bell__reasonlink",
  actions: "kapi-bell__actions"
} as const);
