import { screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTabs } from "./KapiTabs";

/*
 * Regression for React #185 («Maximum update depth exceeded») with `overflow="menu"` (2.25.1).
 *
 * In Chromium the loop was: a pick from «Más» swaps a tab of another width into the row, the sliding
 * indicator still sits on the old tab and overflows the narrower tablist, so the scroll-edge tracker
 * sets `data-edge-*`; the edge pseudo-elements change the strip's geometry, the overflow goes away,
 * the edge clears, the overflow comes back… one setState per commit, forever. jsdom has no layout,
 * so the mock below plays that feedback: the tablist overflows exactly while it has no edge marker.
 *
 * Widths are the measured ones (Chromium, 1366px viewport) of the five real labels; the bar is 720px.
 */
const WIDTHS: Record<string, number> = {
  "Último estado en materias": 184,
  "Historial de mesas de examen": 206,
  "Historial de materias cursadas": 209,
  "Actuación provisoria": 151,
  "Promociones pendientes": 175
};
const ITEMS = [
  { id: "estado", label: "Último estado en materias" },
  { id: "mesas", label: "Historial de mesas de examen" },
  { id: "cursadas", label: "Historial de materias cursadas" },
  { id: "provisoria", label: "Actuación provisoria" },
  { id: "promociones", label: "Promociones pendientes" }
];

let barWidth = 720;
const rect = HTMLElement.prototype.getBoundingClientRect;
const scrollWidth = Object.getOwnPropertyDescriptor(Element.prototype, "scrollWidth");
const clientWidth = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");

beforeEach(() => {
  barWidth = 720;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const width = this.classList.contains("kapi-tabsbar")
      ? barWidth
      : this.getAttribute("role") === "tab"
        ? (WIDTHS[this.textContent ?? ""] ?? 100)
        : this.classList.contains("kapi-tabsmore")
          ? 82
          : 0;
    return { x: 0, y: 0, left: 0, top: 0, right: width, bottom: 32, width, height: 32 } as DOMRect;
  };
  Object.defineProperty(Element.prototype, "clientWidth", {
    configurable: true,
    get(this: Element) {
      return this.getAttribute("role") === "tablist" ? 560 : 0;
    }
  });
  Object.defineProperty(Element.prototype, "scrollWidth", {
    configurable: true,
    get(this: Element) {
      if (this.getAttribute("role") !== "tablist") return 0;
      const marked = this.hasAttribute("data-edge-start") || this.hasAttribute("data-edge-end");
      return marked ? 560 : 610;
    }
  });
});
afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = rect;
  if (scrollWidth) Object.defineProperty(Element.prototype, "scrollWidth", scrollWidth);
  if (clientWidth) Object.defineProperty(Element.prototype, "clientWidth", clientWidth);
});

/** Controlled like the consumer: `value` comes from the URL, `onChange` navigates. */
const Routed = () => {
  const [route, setRoute] = useState("estado");
  return (
    <KapiTabs
      aria-label="Historia académica"
      items={ITEMS}
      value={route}
      onChange={setRoute}
      overflow="menu"
    />
  );
};

const rowLabels = () =>
  screen
    .getAllByRole("tab", { hidden: true })
    .filter((t) => !t.hasAttribute("inert"))
    .map((t) => t.textContent);

describe("KapiTabs overflow=menu · picks from «Más» do not loop", () => {
  const pick = async (user: ReturnType<typeof renderKapi>["user"], label: string) => {
    if (rowLabels().includes(label)) {
      await user.click(screen.getByRole("tab", { name: label }));
      return;
    }
    await user.click(screen.getByRole("button", { name: "Más" }));
    await user.click(screen.getByRole("menuitem", { name: label }));
  };

  it.each([
    ["A", ["Promociones pendientes", "Actuación provisoria"]],
    [
      "B",
      [
        "Historial de materias cursadas",
        "Actuación provisoria",
        "Promociones pendientes",
        "Historial de materias cursadas"
      ]
    ]
  ])("path %s ends with the active tab in the row and no error", async (_path, picks) => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { user } = renderKapi(<Routed />);
    for (const label of picks) {
      await pick(user, label);
      const active = screen.getByRole("tab", { selected: true });
      expect(active).toHaveTextContent(label);
      expect(active).not.toHaveAttribute("inert");
      expect(rowLabels()).toContain(label);
    }
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it("menu mode never marks scroll edges on the tablist (the row is sized to fit, it does not scroll)", () => {
    renderKapi(<Routed />);
    const list = screen.getByRole("tablist");
    expect(list).not.toHaveAttribute("data-edge-end");
    expect(list).not.toHaveAttribute("data-edge-start");
  });

  it("a lone active tab wider than the room keeps its full label in `title`", () => {
    barWidth = 260; // room next to «Más»: 260 − 82 = 178 < 184
    renderKapi(<Routed />);
    const active = screen.getByRole("tab", { selected: true });
    expect(rowLabels()).toEqual(["Último estado en materias"]);
    expect(active).toHaveAttribute("title", "Último estado en materias");
  });

  it("tabs that fit carry no `title`", () => {
    renderKapi(<Routed />);
    expect(screen.getByRole("tab", { selected: true })).not.toHaveAttribute("title");
  });
});
