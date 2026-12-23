import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import type { KapiNotification } from "./KapiNotificationBell";
import { KapiNotificationList, type KapiNotificationListProps } from "./KapiNotificationList";

const NOW = new Date(2026, 9, 21, 12);
const day = (d: number) => new Date(2026, 9, d, 9);

const ITEMS: KapiNotification[] = [
  { id: "a", title: "Uno", date: day(21) },
  { id: "b", title: "Dos", date: day(21), read: true, actions: [{ id: "off", label: "Dejar de recibir" }] },
  { id: "c", title: "Tres", date: day(20), href: "/tres" }
];
const MORE: KapiNotification[] = [
  { id: "d", title: "Cuatro", date: day(20) },
  { id: "e", title: "Cinco", date: day(12) }
];

const List = (props: Partial<KapiNotificationListProps>) => (
  <KapiNotificationList items={ITEMS} now={NOW} onItemSelect={() => {}} {...props} />
);

describe("KapiNotificationList · items", () => {
  it("draws the item of the bell and calls `onItemSelect` with it", async () => {
    const onItemSelect = vi.fn();
    const { user } = renderKapi(<List onItemSelect={onItemSelect} />);
    await user.click(screen.getByRole("button", { name: /^Uno/ }));
    expect(onItemSelect).toHaveBeenCalledWith(ITEMS[0], expect.anything());
    expect(screen.getByRole("link", { name: /^Tres/ })).toHaveAttribute("href", "/tres");
  });

  it("without `href` or `onItemSelect` an item is not a control", () => {
    renderKapi(<List onItemSelect={undefined} />);
    expect(screen.queryByRole("button", { name: /^Uno/ })).toBeNull();
    expect(screen.getByText("Uno")).toBeInTheDocument();
  });

  it("says «Sin leer» in text, not only with a color", () => {
    renderKapi(<List />);
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Sin leer");
    expect(rows[1]).not.toHaveTextContent("Sin leer");
  });

  it("no control inside another", () => {
    renderKapi(<List selectable />);
    expect(document.querySelectorAll(":is(a, button, label) :is(a, button)")).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Dejar de recibir Dos" })).toBeInTheDocument();
  });
});

describe("KapiNotificationList · days", () => {
  it("groups by day, each list named by its heading", () => {
    renderKapi(<List />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Hoy", "Ayer"]);
    expect(within(screen.getByRole("list", { name: "Hoy" })).getAllByRole("listitem")).toHaveLength(2);
  });

  it("the heading level is configurable", () => {
    renderKapi(<List groupTitleAs="h2" />);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(2);
  });

  it("the headings follow the locale", () => {
    renderKapi(
      <KapiLocaleProvider locale="en">
        <List />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("heading", { name: "Yesterday" })).toBeInTheDocument();
  });

  it("`groupByDay={false}` is one list without headings", () => {
    renderKapi(<List groupByDay={false} />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByRole("list", { name: "Notificaciones" })).toBeInTheDocument();
  });
});

describe("KapiNotificationList · selection", () => {
  const box = (name: string) => screen.getByRole("checkbox", { name });

  it("has no checkboxes unless `selectable`", () => {
    renderKapi(<List />);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("uncontrolled: starts with `defaultSelectedIds`, keeps the change and reports it", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <List selectable defaultSelectedIds={["a"]} onSelectedIdsChange={onChange} />
    );
    expect(box("Seleccionar Uno")).toBeChecked();
    await user.click(box("Seleccionar Tres"));
    expect(onChange).toHaveBeenCalledWith(["a", "c"]);
    expect(box("Seleccionar Tres")).toBeChecked();
  });

  it("controlled: `selectedIds` rules", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<List selectable selectedIds={[]} onSelectedIdsChange={onChange} />);
    await user.click(box("Seleccionar Uno"));
    expect(onChange).toHaveBeenCalledWith(["a"]);
    expect(box("Seleccionar Uno")).not.toBeChecked();
  });

  it("choosing with the checkbox does not open the item", async () => {
    const onItemSelect = vi.fn();
    const { user } = renderKapi(<List selectable onItemSelect={onItemSelect} />);
    await user.click(box("Seleccionar Uno"));
    expect(onItemSelect).not.toHaveBeenCalled();
  });

  it("«Seleccionar todas» selects and clears, and is mixed with some", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <List selectable defaultSelectedIds={["a"]} onSelectedIdsChange={onChange} />
    );
    expect(box("Seleccionar todas")).toBePartiallyChecked();
    await user.click(box("Seleccionar todas"));
    expect(onChange).toHaveBeenLastCalledWith(["a", "b", "c"]);
    await user.click(box("Seleccionar todas"));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("Shift + click selects the range", () => {
    const onChange = vi.fn();
    renderKapi(<List selectable onSelectedIdsChange={onChange} />);
    fireEvent.click(box("Seleccionar Uno"));
    fireEvent.click(box("Seleccionar Tres"), { shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith(["a", "b", "c"]);
  });
});

describe("KapiNotificationList · load more", () => {
  /** An app that loads a page when `finish` is called. */
  const Owner = ({ last = false, control }: { last?: boolean; control: { finish?: () => void } }) => {
    const [items, setItems] = useState(ITEMS);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    control.finish = () => {
      setItems((prev) => [...prev, ...MORE]);
      setLoadingMore(false);
      if (last) setHasMore(false);
    };
    return (
      <List
        items={items}
        hasMore={hasMore}
        loadingMore={loadingMore}
        onLoadMore={() => setLoadingMore(true)}
      />
    );
  };

  it("no button without `onLoadMore` or with `hasMore={false}`", () => {
    const { rerender } = renderKapi(<List />);
    expect(screen.queryByRole("button", { name: "Cargar más" })).toBeNull();
    rerender(<List onLoadMore={() => {}} hasMore={false} />);
    expect(screen.queryByRole("button", { name: "Cargar más" })).toBeNull();
  });

  it("the focus stays on the button and the number of new items is announced", async () => {
    const control: { finish?: () => void } = {};
    const { user } = renderKapi(<Owner control={control} />);
    const button = screen.getByRole("button", { name: "Cargar más" });
    await user.click(button);
    expect(button).toHaveAttribute("aria-busy", "true");
    act(() => control.finish!());
    expect(button).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Se cargaron 2 notificaciones más");
  });

  it("with the last page the button goes away and the focus lands on the first new item", async () => {
    const control: { finish?: () => void } = {};
    const { user } = renderKapi(<Owner last control={control} />);
    await user.click(screen.getByRole("button", { name: "Cargar más" }));
    act(() => control.finish!());
    expect(screen.queryByRole("button", { name: "Cargar más" })).toBeNull();
    expect(screen.getByRole("button", { name: /^Cuatro/ })).toHaveFocus();
  });

  it("items that arrive on their own are not announced as loaded", () => {
    const { rerender } = renderKapi(<List onLoadMore={() => {}} />);
    rerender(<List onLoadMore={() => {}} items={[...ITEMS, ...MORE]} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("if it fails, the same button retries, keeps the focus and the items stay", async () => {
    const onRetry = vi.fn();
    const { user, rerender } = renderKapi(<List onLoadMore={() => {}} onRetry={onRetry} />);
    const button = screen.getByRole("button", { name: "Cargar más" });
    await user.click(button);
    rerender(<List onLoadMore={() => {}} onRetry={onRetry} error="Sin conexión." />);
    expect(button).toHaveFocus();
    expect(button).toHaveTextContent("Reintentar");
    expect(screen.getAllByRole("button", { name: "Reintentar" })).toHaveLength(1);
    expect(screen.getByRole("alert")).toHaveTextContent("Sin conexión.");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    await user.click(button);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("a retry followed only with `retrying` also ends, even if nothing arrives", async () => {
    const more = { onLoadMore: () => {}, onRetry: () => {} };
    const { user, rerender } = renderKapi(<List {...more} />);
    await user.click(screen.getByRole("button", { name: "Cargar más" }));
    rerender(<List {...more} error="Sin conexión." />);
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    rerender(<List {...more} error="Sin conexión." retrying />);
    rerender(<List {...more} />);
    expect(screen.getByRole("status")).toHaveTextContent("No hay más notificaciones");
  });

  it("without items but with pages left, it still offers them, keeps the focus and announces", async () => {
    const onLoadMore = vi.fn();
    const { user, rerender } = renderKapi(<List items={[]} onLoadMore={onLoadMore} hasMore />);
    expect(screen.getByText("No tienes notificaciones")).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Cargar más" });
    await user.click(button);
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    rerender(<List items={[]} onLoadMore={onLoadMore} hasMore error="Sin conexión." />);
    expect(screen.getAllByRole("button", { name: "Reintentar" })).toEqual([button]);
    rerender(<List items={MORE} onLoadMore={onLoadMore} hasMore />);
    expect(button).toHaveFocus();
    expect(screen.getByText("Se cargaron 2 notificaciones más")).toBeInTheDocument();
    rerender(<List items={[]} onLoadMore={onLoadMore} hasMore={false} />);
    expect(screen.queryByRole("button", { name: "Cargar más" })).toBeNull();
  });
});

describe("KapiNotificationList · states", () => {
  it("empty: the default text or `emptyMessage`", () => {
    const { rerender } = renderKapi(<List items={[]} />);
    expect(screen.getByText("No tienes notificaciones")).toBeInTheDocument();
    rerender(<List items={[]} emptyMessage="Todo al día" />);
    expect(screen.getByText("Todo al día")).toBeInTheDocument();
  });

  it("loading: announces it and draws placeholders; with items it keeps them", () => {
    const { container, rerender } = renderKapi(<List items={[]} loading />);
    expect(screen.getByText("Cargando notificaciones…")).toBeInTheDocument();
    expect(container.querySelectorAll(".kapi-sk").length).toBeGreaterThan(0);
    rerender(<List loading />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("group", { name: "Notificaciones" })).toHaveAttribute("aria-busy", "true");
  });

  it("error without items: replaces the list and retries", async () => {
    const onRetry = vi.fn();
    const { user } = renderKapi(<List items={[]} error onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("No se pudieron cargar las notificaciones");
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("error with items: keeps them and offers the retry above", async () => {
    const onRetry = vi.fn();
    const { user } = renderKapi(<List error="Sin conexión." onRetry={onRetry} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("alert")).toHaveTextContent("Sin conexión.");
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("when the retry above goes away, the focus lands on the first item", async () => {
    const Owner = () => {
      const [failed, setFailed] = useState(true);
      return <List error={failed} onRetry={() => setFailed(false)} />;
    };
    const { user, container } = renderKapi(<Owner />);
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(container.querySelector("li")).toContainElement(document.activeElement as HTMLElement);
  });

  it("removing the focused item moves the focus to the one that takes its place", async () => {
    const Owner = () => {
      const [items, setItems] = useState(ITEMS);
      const drop = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));
      return (
        <List
          items={items.map((i) => ({
            ...i,
            actions: [{ id: "x", label: "Archivar", onClick: () => drop(i.id) }]
          }))}
        />
      );
    };
    const { user } = renderKapi(<Owner />);
    await user.click(screen.getByRole("button", { name: "Archivar Dos" }));
    expect(screen.getByRole("link", { name: /^Tres/ })).toHaveFocus();
  });

  it("native attributes go to the root", () => {
    renderKapi(<List data-testid="root" className="extra" aria-label="Avisos" />);
    expect(screen.getByTestId("root")).toHaveClass("kapi-notiflist", "extra");
    expect(screen.getByRole("group", { name: "Avisos" })).toBe(screen.getByTestId("root"));
  });

  it("has no axe violations with everything on", async () => {
    const { container } = renderKapi(
      <List selectable error="Sin conexión." onRetry={() => {}} onLoadMore={() => {}} />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("notificationItem.css", () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "notificationItem.css"), "utf8");
  it("the reason link reaches the touch size and nothing depends on hover to be seen", () => {
    const coarse = css.slice(css.indexOf("@media (pointer: coarse), (max-width: 768px)"));
    expect(coarse).toMatch(/\.kapi-bell__reasonlink\s*\{[^}]*min-height: var\(--kapi-tap\)/);
    expect(css).not.toMatch(/:hover[^{,]*__(extra|reason|actions)/);
    expect(css).not.toMatch(/__(extra|reason|reasonlink|actions)\s*\{[^}]*(opacity: 0|hidden|display: none)/);
  });
});
