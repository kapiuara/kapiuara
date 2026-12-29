import { act, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { setMediaMatches } from "../../test/matchMedia";
import { renderKapi } from "../../test/renderKapi";
import { SHELL_MOBILE_QUERY, SHELL_NARROW_QUERY } from "../../hooks/useMediaQuery";
import { KapiNavPanel, type KapiNavPanelProps } from "./KapiNavPanel";
import type { KapiNavNode } from "./navModel";

const TREE: KapiNavNode[] = [
  {
    id: "data",
    label: "Datos",
    children: [
      {
        id: "tables",
        label: "Tablas",
        children: [
          { id: "filters", label: "Filtros" },
          { id: "bulk", label: "Masivas", keywords: ["KapiBulkBar"], disabled: true }
        ]
      },
      { id: "calendar", label: "Calendario" }
    ]
  },
  {
    id: "forms",
    label: "Formularios",
    children: [
      { id: "date", label: "Fecha", keywords: ["calendario"] },
      { id: "help", label: "Ayuda", href: "#ayuda" }
    ]
  }
];

const onSelect = vi.fn();
const Harness = (props: Partial<KapiNavPanelProps>) => {
  const [id, setId] = useState("calendar");
  return (
    <KapiNavPanel
      tree={TREE}
      currentId={id}
      searchable
      onSelect={(next) => {
        onSelect(next);
        setId(next);
      }}
      {...props}
    />
  );
};
const field = () => screen.getByRole("searchbox", { name: "Buscar en el menú" });
const panel = () => screen.getByRole("complementary");
const items = () => Array.from(panel().querySelectorAll(".kapi-ctxitem"), (el) => el.textContent);

afterEach(() => {
  onSelect.mockClear();
  act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: false, [SHELL_NARROW_QUERY]: false }));
});

describe("KapiNavPanel searchable", () => {
  it("has no field by default", () => {
    renderKapi(<KapiNavPanel tree={TREE} currentId="calendar" />);
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("searches the whole tree, current area first, and says where each result lives", async () => {
    const { user, container } = renderKapi(<Harness />);
    await user.type(field(), "calendario");
    expect(items()).toEqual(["Calendario", "Fecha"]);
    expect(within(panel()).getByText("Formularios")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("choosing a result of another area navigates and ends the search", async () => {
    const { user } = renderKapi(<Harness />);
    await user.type(field(), "fecha");
    await user.click(screen.getByRole("button", { name: "Fecha" }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("date");
    expect(field()).toHaveValue("");
    expect(screen.getByRole("button", { name: "Fecha" })).toHaveAttribute("aria-current", "page");
  });

  it("Enter goes to the first result that can be chosen; Escape clears", async () => {
    const { user } = renderKapi(<Harness />);
    await user.type(field(), "bulkbar{Enter}");
    expect(onSelect).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(field()).toHaveValue("");
    await user.type(field(), "tablas{Enter}");
    expect(onSelect).toHaveBeenCalledExactlyOnceWith("filters");
  });

  it("announces that nothing matches, and Enter does nothing", async () => {
    const { user } = renderKapi(<Harness />);
    await user.type(field(), "zzz{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Nada coincide con la búsqueda.");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("ends the search when the page changes from outside the panel", async () => {
    const { user, rerender } = renderKapi(<KapiNavPanel tree={TREE} currentId="calendar" searchable />);
    await user.type(field(), "fecha");
    rerender(<KapiNavPanel tree={TREE} currentId="help" searchable />);
    expect(field()).toHaveValue("");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("a link result ends the search too", async () => {
    const { user } = renderKapi(<Harness />);
    await user.type(field(), "ayuda");
    await user.click(screen.getByRole("link", { name: "Ayuda" }));
    expect(field()).toHaveValue("");
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("on the phone a result of another area closes the drawer; Escape clears before closing", async () => {
    act(() => setMediaMatches({ [SHELL_MOBILE_QUERY]: true, [SHELL_NARROW_QUERY]: true }));
    const onOpenChange = vi.fn();
    const { user } = renderKapi(<Harness defaultOpen onOpenChange={onOpenChange} />);
    await user.type(field(), "fecha{Escape}");
    expect(field()).toHaveValue("");
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.type(field(), "fecha");
    await user.click(screen.getByRole("button", { name: "Fecha" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });
});

describe("KapiNavPanel current item", () => {
  it("scrolls the panel, not the page, until the current item shows", () => {
    const overflow = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(900);
    const height = vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(300);
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement
    ) {
      return this.getAttribute("aria-current") === "page"
        ? new DOMRect(0, 700, 200, 34)
        : new DOMRect(0, 0, 200, 300);
    });
    const css = document.head.appendChild(document.createElement("style"));
    css.textContent = ".demo-scroll { overflow-y: auto }";
    try {
      renderKapi(
        <KapiNavPanel tree={TREE} currentId="calendar" searchable classNames={{ body: "demo-scroll" }} />
      );
      const body = document.querySelector<HTMLElement>(".demo-scroll")!;
      expect(body.scrollTop).toBe(434);
      expect(document.documentElement.scrollTop).toBe(0);
    } finally {
      css.remove();
      [overflow, height, rect].forEach((spy) => spy.mockRestore());
    }
  });
});
