import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiTabs, type KapiTabsProps } from "./KapiTabs";

/*
 * No layout in jsdom: the bar measures 350px, each tab 100px and the «Más» button 60px. Room for
 * tabs next to the button: 350 − 60 = 290 → two tabs; the other four go to the menu.
 */
let barWidth = 350;
const original = HTMLElement.prototype.getBoundingClientRect;
beforeEach(() => {
  barWidth = 350;
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const width = this.classList.contains("kapi-tabsbar")
      ? barWidth
      : this.getAttribute("role") === "tab"
        ? 100
        : this.classList.contains("kapi-tabsmore")
          ? 60
          : 0;
    return { x: 0, y: 0, left: 0, top: 0, right: width, bottom: 32, width, height: 32 } as DOMRect;
  };
});
afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = original;
});

const items = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id, label: id.toUpperCase() }));

const Owner = ({ initial = "a", ...props }: { initial?: string } & Partial<KapiTabsProps>) => {
  const [value, setValue] = useState(initial);
  return (
    <KapiTabs
      aria-label="Secciones"
      items={items}
      value={value}
      onChange={setValue}
      overflow="menu"
      {...props}
    />
  );
};

const tab = (name: string) => screen.getByText(name, { selector: '[role="tab"]' });
const inRow = () =>
  screen
    .getAllByRole("tab", { hidden: true })
    .filter((t) => !t.hasAttribute("inert"))
    .map((t) => t.textContent);

describe("KapiTabs overflow=menu", () => {
  it("keeps the tabs that fit and sends the rest to a «Más» menu outside the tablist", async () => {
    const { user } = renderKapi(<Owner />);
    expect(inRow()).toEqual(["A", "B"]);
    for (const name of ["C", "D", "E", "F"]) {
      expect(tab(name)).toHaveAttribute("inert");
      expect(tab(name)).toHaveClass("kapi-tab--overflow");
    }
    const more = screen.getByRole("button", { name: "Más" });
    expect(within(screen.getByRole("tablist")).queryByRole("button", { name: "Más" })).toBeNull();

    await user.click(more);
    const menu = screen.getByRole("menu");
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((i) => i.textContent)
    ).toEqual(["C", "D", "E", "F"]);
  });

  it("choosing a menu item selects it (onChange) and swaps it into the last visible slot", async () => {
    const onChange = vi.fn();
    const Spy = () => {
      const [value, setValue] = useState("a");
      return (
        <KapiTabs
          aria-label="Secciones"
          items={items}
          value={value}
          onChange={(id) => {
            onChange(id);
            setValue(id);
          }}
          overflow="menu"
        />
      );
    };
    const { user } = renderKapi(<Spy />);
    await user.click(screen.getByRole("button", { name: "Más" }));
    await user.click(screen.getByRole("menuitem", { name: "E" }));
    expect(onChange).toHaveBeenCalledWith("e");
    expect(inRow()).toEqual(["A", "E"]);
    expect(tab("E")).toHaveAttribute("aria-selected", "true");
    expect(tab("B")).toHaveAttribute("inert");
    await user.click(screen.getByRole("button", { name: "Más" }));
    expect(screen.getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["B", "C", "D", "F"]);
  });

  it("an active tab that starts in the overflow is shown in the row", () => {
    renderKapi(<Owner initial="e" />);
    expect(inRow()).toEqual(["A", "E"]);
  });

  it("arrow keys rove over the visible tabs only", async () => {
    const { user } = renderKapi(<Owner initial="b" />);
    tab("B").focus();
    await user.keyboard("{ArrowRight}");
    expect(tab("A")).toHaveFocus();
    expect(tab("A")).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{End}");
    expect(tab("B")).toHaveFocus();
  });

  it("without overflow there is no menu button", () => {
    barWidth = 800;
    renderKapi(<Owner />);
    expect(inRow()).toEqual(["A", "B", "C", "D", "E", "F"]);
    expect(screen.queryByRole("button", { name: "Más" })).toBeNull();
  });

  it("the label goes through the locale system; the prop wins", () => {
    const { unmount } = renderKapi(
      <KapiLocaleProvider locale="en" labels={{ tabs: { more: "More" } }}>
        <Owner />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "More" })).toBeInTheDocument();
    unmount();
    renderKapi(<Owner labels={{ more: "Otras" }} />);
    expect(screen.getByRole("button", { name: "Otras" })).toBeInTheDocument();
  });

  it("the default (scroll) keeps every tab in the strip, with no menu", () => {
    renderKapi(<Owner overflow={undefined} />);
    expect(inRow()).toEqual(["A", "B", "C", "D", "E", "F"]);
    expect(screen.queryByRole("button", { name: "Más" })).toBeNull();
    expect(document.querySelector(".kapi-tabsbar")).toBeNull();
  });

  it("has no axe violations, closed and with the menu open", async () => {
    const { container, user } = renderKapi(<Owner />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: "Más" }));
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
