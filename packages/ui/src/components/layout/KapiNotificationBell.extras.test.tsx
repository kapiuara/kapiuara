import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiNotificationBell, type KapiNotification } from "./KapiNotificationBell";

const NOW = new Date(2026, 9, 21, 12);
const panel = () => within(screen.getByRole("dialog"));

const rich = (over: Partial<KapiNotification> = {}): KapiNotification => ({
  id: "a",
  title: "Nueva solicitud",
  date: new Date(2026, 9, 20, 12),
  source: { id: "forms", label: "Formularios", tone: "info" },
  reason: { text: "Porque sigues este formulario.", href: "/avisos/forms" },
  actions: [{ id: "read", label: "Marcar como leída" }],
  ...over
});
const PLAIN: KapiNotification = { id: "b", title: "Pago aprobado", read: true };

describe("KapiNotificationBell · item", () => {
  it("names the source system and marks it with a color", () => {
    renderKapi(<KapiNotificationBell defaultOpen now={NOW} items={[rich()]} />);
    const source = panel().getByText("Formularios");
    expect(source).toHaveClass("kapi-badge--info");
    expect(source.querySelector(".kapi-badge__dot")).toBeInTheDocument();
  });

  it("the source icon replaces the color dot", () => {
    renderKapi(
      <KapiNotificationBell
        defaultOpen
        items={[rich({ source: { id: "f", label: "Formularios", icon: <i data-testid="ico" /> } })]}
      />
    );
    expect(panel().getByTestId("ico")).toBeInTheDocument();
    expect(panel().getByText("Formularios").querySelector(".kapi-badge__dot")).toBeNull();
  });

  it("`dateText` replaces the relative text and `date` stays as the machine value", () => {
    renderKapi(<KapiNotificationBell defaultOpen now={NOW} items={[rich({ dateText: "20/10, 12 h" })]} />);
    const time = document.querySelector("time")!;
    expect(time).toHaveTextContent("20/10, 12 h");
    expect(time).toHaveAttribute("datetime", new Date(2026, 9, 20, 12).toISOString());
    expect(panel().queryByText("ayer")).toBeNull();
  });

  it("`dateText` without `date` is shown without a <time>", () => {
    renderKapi(
      <KapiNotificationBell defaultOpen items={[{ id: "x", title: "Hola", dateText: "hace un rato" }]} />
    );
    expect(panel().getByText("hace un rato").tagName).toBe("SPAN");
    expect(document.querySelector("time")).toBeNull();
  });

  it("an item with actions or a reason link has no control inside another", () => {
    renderKapi(<KapiNotificationBell defaultOpen items={[rich({ href: "/s/1" }), rich({ id: "c" })]} />);
    expect(document.querySelectorAll(":is(a, button) :is(a, button)")).toHaveLength(0);
    expect(panel().getAllByRole("link", { name: /Nueva solicitud.*Formularios/ })).toHaveLength(1);
  });

  it("each action and reason link says which notification it belongs to", () => {
    renderKapi(<KapiNotificationBell defaultOpen items={[rich()]} />);
    expect(panel().getByRole("button", { name: "Marcar como leída Nueva solicitud" })).toBeInTheDocument();
    expect(panel().getByRole("link", { name: "Configurar Nueva solicitud" })).toHaveAttribute(
      "href",
      "/avisos/forms"
    );
  });

  it("a reason as plain text has no link", () => {
    renderKapi(<KapiNotificationBell defaultOpen items={[rich({ reason: "Eres responsable." })]} />);
    expect(panel().getByText("Eres responsable.")).toBeInTheDocument();
    expect(panel().queryByRole("link")).toBeNull();
  });

  it("an action runs without choosing the item and leaves the panel open", async () => {
    const onClick = vi.fn();
    const onItemSelect = vi.fn();
    const { user } = renderKapi(
      <KapiNotificationBell
        defaultOpen
        onItemSelect={onItemSelect}
        items={[rich({ actions: [{ id: "read", label: "Marcar como leída", onClick }] })]}
      />
    );
    await user.click(panel().getByRole("button", { name: /^Marcar como leída/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onItemSelect).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("an action with `href` is a link and closes the panel", async () => {
    const onClick = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const { user } = renderKapi(
      <KapiNotificationBell
        defaultOpen
        items={[rich({ actions: [{ id: "open", label: "Abrir", href: "/s/1", onClick }] })]}
      />
    );
    await user.click(panel().getByRole("link", { name: /^Abrir/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("arrows go across items, also from an action, and Tab reaches the actions", async () => {
    const { user } = renderKapi(<KapiNotificationBell defaultOpen items={[rich(), PLAIN]} />);
    const first = panel().getByRole("button", { name: /^Nueva solicitud/ });
    expect(first).toHaveFocus();
    await user.tab();
    expect(panel().getByRole("link", { name: /^Configurar/ })).toHaveFocus();
    await user.tab();
    expect(panel().getByRole("button", { name: /^Marcar como leída/ })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(panel().getByRole("button", { name: /^Pago aprobado/ })).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(first).toHaveFocus();
  });

  it("when the used action disappears the focus stays in its item", async () => {
    const Owner = () => {
      const [read, setRead] = useState(false);
      const actions = read ? [] : [{ id: "read", label: "Marcar como leída", onClick: () => setRead(true) }];
      return <KapiNotificationBell defaultOpen items={[PLAIN, rich({ read, actions })]} />;
    };
    const { user } = renderKapi(<Owner />);
    await user.click(panel().getByRole("button", { name: /^Marcar como leída/ }));
    expect(panel().getByRole("button", { name: /^Nueva solicitud/ })).toHaveFocus();
  });
});

describe("KapiNotificationBell · tabs and foot", () => {
  it("has no tabs unless asked", () => {
    renderKapi(<KapiNotificationBell defaultOpen items={[rich()]} />);
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("«Sin leer» filters, and the first focus is still the first notification", async () => {
    const onTabChange = vi.fn();
    const { user } = renderKapi(
      <KapiNotificationBell defaultOpen tabs onTabChange={onTabChange} items={[rich(), PLAIN]} />
    );
    expect(panel().getByRole("button", { name: /^Nueva solicitud/ })).toHaveFocus();
    expect(panel().getByRole("tab", { name: "Todas" })).toHaveAttribute("aria-selected", "true");
    await user.click(panel().getByRole("tab", { name: /Sin leer/ }));
    expect(onTabChange).toHaveBeenCalledWith("unread");
    expect(panel().queryByText("Pago aprobado")).toBeNull();
    expect(panel().getByText("Nueva solicitud")).toBeInTheDocument();
  });

  it("controlled: `tab` rules", async () => {
    const onTabChange = vi.fn();
    const { user } = renderKapi(
      <KapiNotificationBell defaultOpen tabs tab="unread" onTabChange={onTabChange} items={[rich(), PLAIN]} />
    );
    await user.click(panel().getByRole("tab", { name: "Todas" }));
    expect(onTabChange).toHaveBeenCalledWith("all");
    expect(panel().queryByText("Pago aprobado")).toBeNull();
  });

  it("`defaultTab` starts there and an empty «Sin leer» has its own text", () => {
    renderKapi(<KapiNotificationBell defaultOpen tabs defaultTab="unread" items={[PLAIN]} />);
    expect(panel().getByRole("tabpanel")).toHaveTextContent("No tienes notificaciones sin leer");
  });

  it("End on a tab moves the tabs, not the items", async () => {
    const { user } = renderKapi(<KapiNotificationBell defaultOpen tabs items={[rich(), PLAIN]} />);
    await user.click(panel().getByRole("tab", { name: "Todas" }));
    await user.keyboard("{End}");
    expect(panel().getByRole("tab", { name: /Sin leer/ })).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(panel().getByRole("button", { name: /^Nueva solicitud/ })).toHaveFocus();
  });

  it("reading the last one from «Sin leer» leaves the focus in the panel", async () => {
    const Owner = () => {
      const [read, setRead] = useState(false);
      const actions = [{ id: "read", label: "Marcar como leída", onClick: () => setRead(true) }];
      return <KapiNotificationBell defaultOpen tabs defaultTab="unread" items={[rich({ read, actions })]} />;
    };
    const { user } = renderKapi(<Owner />);
    await user.click(panel().getByRole("button", { name: /^Marcar como leída/ }));
    expect(screen.getByRole("dialog")).toHaveFocus();
  });

  it("«Preferencias» goes next to «Ver todas», calls and closes", async () => {
    const onPreferences = vi.fn();
    const { user } = renderKapi(
      <KapiNotificationBell defaultOpen items={[PLAIN]} onViewAll={() => {}} onPreferences={onPreferences} />
    );
    expect(panel().getByRole("button", { name: "Ver todas" })).toBeInTheDocument();
    await user.click(panel().getByRole("button", { name: "Preferencias" }));
    expect(onPreferences).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("has no axe violations with everything on", async () => {
    const { container } = renderKapi(
      <KapiNotificationBell
        defaultOpen
        tabs
        now={NOW}
        items={[rich(), PLAIN]}
        onMarkAllRead={() => {}}
        onViewAll={() => {}}
        onPreferences={() => {}}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
