import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiNotificationBell, type KapiNotification } from "./KapiNotificationBell";

const ITEMS: KapiNotification<"a" | "b" | "c">[] = [
  { id: "a", title: "Nueva solicitud", description: "Ana pidió acceso", read: false },
  { id: "b", title: "Pago aprobado", read: false, href: "/pagos/7" },
  { id: "c", title: "Recordatorio", read: true }
];

const bell = (name: RegExp | string = /Notificaciones/) => screen.getByRole("button", { name });
const panel = () => screen.getByRole("dialog", { name: "Notificaciones" });

describe("KapiNotificationBell (DOM)", () => {
  it("badge con las no leídas y nombre accesible con el conteo; sin no leídas no hay badge", () => {
    const { container, rerender } = renderKapi(<KapiNotificationBell items={ITEMS} />);
    expect(bell("Notificaciones, 2 sin leer")).toHaveAttribute("aria-expanded", "false");
    expect(container.querySelector(".kapi-bell__badge")).toHaveTextContent("2");
    rerender(<KapiNotificationBell items={ITEMS.map((i) => ({ ...i, read: true }))} />);
    expect(bell("Notificaciones")).toBeInTheDocument();
    expect(container.querySelector(".kapi-bell__badge")).toBeNull();
  });

  it("el badge respeta `max`", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ id: `n${i}`, title: `N${i}` }));
    const { container } = renderKapi(<KapiNotificationBell items={many} max={9} />);
    expect(container.querySelector(".kapi-bell__badge")).toHaveTextContent("9+");
    expect(bell("Notificaciones, 12 sin leer")).toBeInTheDocument();
  });

  it("abre el panel, enfoca la primera notificación y marca las no leídas", async () => {
    const { user } = renderKapi(<KapiNotificationBell items={ITEMS} />);
    await user.click(bell());
    expect(bell()).toHaveAttribute("aria-expanded", "true");
    const first = within(panel()).getByRole("button", { name: /Nueva solicitud/ });
    expect(first).toHaveFocus();
    expect(first).toHaveTextContent("Sin leer");
    expect(within(panel()).getByRole("button", { name: /Recordatorio/ })).not.toHaveTextContent("Sin leer");
    expect(within(panel()).getByRole("link", { name: /Pago aprobado/ })).toHaveAttribute("href", "/pagos/7");
  });

  it("una fecha inválida no tumba el panel: el ítem se muestra sin <time>", async () => {
    const items: KapiNotification[] = [
      { id: "x", title: "Fecha rota", date: new Date("no es fecha") },
      { id: "y", title: "Con fecha", date: new Date() }
    ];
    const { user, container } = renderKapi(<KapiNotificationBell items={items} />);
    await user.click(bell());
    expect(within(panel()).getByRole("button", { name: /Fecha rota/ })).toBeInTheDocument();
    expect(container.ownerDocument.querySelectorAll(".kapi-bell__date")).toHaveLength(1);
  });

  it("flechas (con vuelta), Home y End recorren las notificaciones", async () => {
    const { user } = renderKapi(<KapiNotificationBell items={ITEMS} />);
    await user.click(bell());
    const p = within(panel());
    await user.keyboard("{ArrowDown}");
    expect(p.getByRole("link", { name: /Pago aprobado/ })).toHaveFocus();
    await user.keyboard("{End}");
    expect(p.getByRole("button", { name: /Recordatorio/ })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(p.getByRole("button", { name: /Nueva solicitud/ })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(p.getByRole("button", { name: /Recordatorio/ })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(p.getByRole("button", { name: /Nueva solicitud/ })).toHaveFocus();
  });

  it("Escape cierra y devuelve el foco a la campana", async () => {
    const onOpenChange = vi.fn();
    const { user } = renderKapi(<KapiNotificationBell items={ITEMS} onOpenChange={onOpenChange} />);
    await user.click(bell());
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(bell()).toHaveFocus();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("click en un ítem llama a onItemSelect con el ítem y cierra", async () => {
    const onItemSelect = vi.fn();
    const { user } = renderKapi(<KapiNotificationBell items={ITEMS} onItemSelect={onItemSelect} />);
    await user.click(bell());
    await user.click(within(panel()).getByRole("button", { name: /Recordatorio/ }));
    expect(onItemSelect).toHaveBeenCalledWith(ITEMS[2], expect.anything());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(bell()).toHaveFocus();
  });

  it("click afuera cierra", async () => {
    const { user } = renderKapi(
      <>
        <KapiNotificationBell items={ITEMS} />
        <button type="button">Afuera</button>
      </>
    );
    await user.click(bell());
    await user.click(screen.getByRole("button", { name: "Afuera" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("'Marcar todas como leídas' solo con no leídas y onMarkAllRead; 'Ver todas' llama y cierra", async () => {
    const Owner = ({ onViewAll }: { onViewAll: () => void }) => {
      const [items, setItems] = useState(ITEMS);
      return (
        <KapiNotificationBell
          items={items}
          onMarkAllRead={() => setItems((list) => list.map((i) => ({ ...i, read: true })))}
          onViewAll={onViewAll}
        />
      );
    };
    const onViewAll = vi.fn();
    const { user } = renderKapi(<Owner onViewAll={onViewAll} />);
    await user.click(bell());
    await user.click(within(panel()).getByRole("button", { name: "Marcar todas como leídas" }));
    expect(within(panel()).queryByRole("button", { name: "Marcar todas como leídas" })).toBeNull();
    expect(bell("Notificaciones")).toBeInTheDocument();
    await user.click(within(panel()).getByRole("button", { name: "Ver todas" }));
    expect(onViewAll).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sin onMarkAllRead ni onViewAll no hay acciones", async () => {
    const { user } = renderKapi(<KapiNotificationBell items={ITEMS} />);
    await user.click(bell());
    expect(within(panel()).queryByRole("button", { name: "Marcar todas como leídas" })).toBeNull();
    expect(within(panel()).queryByRole("button", { name: "Ver todas" })).toBeNull();
  });

  it("estados vacío (default o emptyMessage) y de carga", () => {
    const { rerender } = renderKapi(<KapiNotificationBell items={[]} defaultOpen />);
    expect(panel()).toHaveTextContent("No tienes notificaciones");
    rerender(<KapiNotificationBell items={[]} defaultOpen emptyMessage="Todo al día" />);
    expect(panel()).toHaveTextContent("Todo al día");
    rerender(<KapiNotificationBell items={ITEMS} defaultOpen loading />);
    expect(within(panel()).getByRole("status")).toHaveTextContent("Cargando notificaciones…");
    expect(within(panel()).queryByRole("list")).toBeNull();
  });

  it("muestra la fecha relativa", () => {
    const date = new Date(Date.now() - 5 * 60_000);
    renderKapi(<KapiNotificationBell items={[{ id: "x", title: "Hola", date }]} defaultOpen />);
    const time = panel().querySelector("time");
    expect(time).toHaveTextContent("hace 5 minutos");
    expect(time).toHaveAttribute("datetime", date.toISOString());
  });

  it("`now` fija la hora de referencia de las fechas relativas", () => {
    const now = new Date("2026-10-21T12:00:00Z");
    renderKapi(
      <KapiNotificationBell
        items={[{ id: "x", title: "Hola", date: "2026-10-20T12:00:00Z" }]}
        now={now}
        defaultOpen
      />
    );
    expect(panel().querySelector("time")).toHaveTextContent("ayer");
  });

  it("controlado: `open` manda y onOpenChange informa", async () => {
    const onOpenChange = vi.fn();
    const { user } = renderKapi(
      <KapiNotificationBell items={ITEMS} open={false} onOpenChange={onOpenChange} />
    );
    await user.click(bell());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("passthrough al botón, ref y onClick con preventDefault", async () => {
    const ref = { current: null as HTMLButtonElement | null };
    const { user } = renderKapi(
      <KapiNotificationBell
        items={ITEMS}
        ref={ref}
        id="campana"
        className="extra"
        data-testid="bell"
        onClick={(e) => e.preventDefault()}
      />
    );
    const button = screen.getByTestId("bell");
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute("id", "campana");
    expect(button).toHaveClass("kapi-bell", "extra");
    await user.click(button);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("textos por labels y por el provider", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ notificationBell: { title: "Avisos", unread: "nuevos" } }}>
        <KapiNotificationBell items={ITEMS} labels={{ unread: "pendientes" }} />
      </KapiLocaleProvider>
    );
    expect(bell("Avisos, 2 pendientes")).toBeInTheDocument();
  });

  it("sin violaciones de axe (cerrado y abierto)", async () => {
    const { container, user } = renderKapi(
      <KapiNotificationBell items={ITEMS} onMarkAllRead={() => {}} onViewAll={() => {}} />
    );
    expect(await axe(container)).toHaveNoViolations();
    await user.click(bell());
    expect(await axe(container)).toHaveNoViolations();
  });
});
