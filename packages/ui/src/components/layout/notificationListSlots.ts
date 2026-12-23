import { defineSlots } from "../slotsLogic";

/**
 * Partes de `notificationList` (ver `slotCatalog.ts` para el contrato). Las del ítem (`row` … `actions`)
 * llevan las clases de la campana, `kapi-bell__*`: es el mismo ítem (`notificationItem.tsx`), y su
 * `data-slot` dice en cuál de los dos está.
 */
export const NOTIFICATION_LIST_SLOTS = defineSlots("notificationList", {
  root: "kapi-notiflist",
  selectAll: "kapi-notiflist__all",
  group: "kapi-notiflist__group",
  day: "kapi-notiflist__day",
  list: "kapi-notiflist__list",
  check: "kapi-notiflist__check",
  skeleton: "kapi-notiflist__skeleton",
  more: "kapi-notiflist__more",
  row: "kapi-bell__row",
  content: "kapi-bell__content",
  item: "kapi-bell__item",
  icon: "kapi-bell__icon",
  body: "kapi-bell__body",
  itemTitle: "kapi-bell__itemtitle",
  description: "kapi-bell__desc",
  meta: "kapi-bell__meta",
  source: "kapi-bell__source",
  date: "kapi-bell__date",
  dot: "kapi-bell__dot",
  extra: "kapi-bell__extra",
  reason: "kapi-bell__reason",
  reasonLink: "kapi-bell__reasonlink",
  actions: "kapi-bell__actions"
} as const);
