import { expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiNotificationBell, type KapiNotification } from "./KapiNotificationBell";

const ITEMS: KapiNotification[] = [
  {
    id: "a",
    title: "Nueva solicitud",
    description: "Falta tu firma",
    date: "2026-10-20T12:00:00Z",
    icon: <i>i</i>
  },
  { id: "b", title: "Pago aprobado", read: true, href: "/pagos/7" }
];

/** The panel as 2.55.0 drew it, captured before the item moved to its own module. */
const BEFORE = [
  '<div id="PANEL" role="dialog" aria-labelledby="TITLE" tabindex="-1" class="kapi-bell__panel" data-slot="notificationBell-panel" style="">',
  '<div class="kapi-bell__head" data-slot="notificationBell-head">',
  '<h2 id="TITLE" class="kapi-bell__title" data-slot="notificationBell-title">Notificaciones</h2>',
  '<button type="button" class="kapi-bell__link" data-slot="notificationBell-link">Marcar todas como leídas</button>',
  "</div>",
  '<ul class="kapi-bell__list" data-slot="notificationBell-list" aria-labelledby="TITLE">',
  "<li>",
  '<button class="kapi-bell__item is-unread" data-slot="notificationBell-item" data-menu-index="0" type="button">',
  '<span class="kapi-bell__icon" data-slot="notificationBell-icon" aria-hidden="true">',
  "<i>i</i>",
  "</span>",
  '<span class="kapi-bell__body" data-slot="notificationBell-body">',
  '<span class="kapi-bell__itemtitle" data-slot="notificationBell-item-title">Nueva solicitud</span>',
  '<span class="kapi-bell__desc" data-slot="notificationBell-description">Falta tu firma</span>',
  '<time class="kapi-bell__date" data-slot="notificationBell-date" datetime="2026-10-20T12:00:00Z">ayer</time>',
  "</span>",
  '<span class="kapi-bell__dot" data-slot="notificationBell-dot">',
  '<span class="kapi-bell__sr">Sin leer</span>',
  "</span>",
  "</button>",
  "</li>",
  "<li>",
  '<a class="kapi-bell__item" data-slot="notificationBell-item" data-menu-index="1" href="/pagos/7">',
  '<span class="kapi-bell__body" data-slot="notificationBell-body">',
  '<span class="kapi-bell__itemtitle" data-slot="notificationBell-item-title">Pago aprobado</span>',
  "</span>",
  "</a>",
  "</li>",
  "</ul>",
  '<div class="kapi-bell__foot" data-slot="notificationBell-foot">',
  '<button type="button" class="kapi-bell__link" data-slot="notificationBell-link">Ver todas</button>',
  "</div>",
  "</div>"
].join("");

/** Generated ids and the measured position are not part of the contract. */
const normalize = (html: string) => {
  const ids = new Map<string, string>();
  return html.replace(/style="[^"]*"/g, 'style=""').replace(/_r_\w+_/g, (id) => {
    if (!ids.has(id)) ids.set(id, ["PANEL", "TITLE"][ids.size] ?? `EXTRA${ids.size}`);
    return ids.get(id)!;
  });
};

it("a bell whose items use none of the new fields renders the same HTML as before", () => {
  renderKapi(
    <KapiNotificationBell
      items={ITEMS}
      now={new Date("2026-10-21T12:00:00Z")}
      onMarkAllRead={() => {}}
      onViewAll={() => {}}
      defaultOpen
    />
  );
  expect(normalize(document.querySelector('[role="dialog"]')!.outerHTML)).toBe(BEFORE);
});
