import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/* jsdom does not apply CSS, so the source is checked. The geometry behind each rule was measured in
   Chromium (the numbers are in the comments of the sheets). */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path: string) => parseRules(readFileSync(join(SRC, path), "utf8"));
const rule = (path: string, selector: string, context = "") =>
  read(path).find((r) => r.selector === selector && r.context === context);
const value = (path: string, selector: string, prop: string, context = "") =>
  rule(path, selector, context)?.props.get(prop)?.value;

describe("the `fill` chain passes the height through a card and a tab panel", () => {
  const CARD = "components/layout/KapiCard.css";
  const TABS = "components/navigation/KapiTabs.css";

  it("a filling card takes the remaining height and never shrinks below its minimum content", () => {
    const selector = ".kapi .kapi-panelcard.kapi-card--fill";
    expect(value(CARD, selector, "flex")).toBe("1");
    expect(value(CARD, selector, "height")).toBe("100%");
    expect(value(CARD, selector, "min-height")).toBe("min-content");
  });

  it("its body is a bounded flex column, so a filling child scrolls inside", () => {
    const selector = ".kapi .kapi-card--fill > .kapi-card__body";
    expect(value(CARD, selector, "display")).toBe("flex");
    expect(value(CARD, selector, "flex-direction")).toBe("column");
    expect(value(CARD, selector, "min-height")).toBe("0");
  });

  it("a card without `fill` keeps its base: a column that may shrink, with a growing body", () => {
    expect(value(CARD, ".kapi .kapi-panelcard", "min-height")).toBe("0");
    expect(value(CARD, ".kapi .kapi-card__body", "flex")).toBe("1");
    expect(rule(CARD, ".kapi .kapi-card__body")?.props.has("display")).toBe(false);
  });

  it("only the visible filling panel becomes a flex column: `hidden` must keep hiding the rest", () => {
    const selector = ".kapi .kapi-tabpanel--fill:not([hidden])";
    expect(value(TABS, selector, "display")).toBe("flex");
    expect(value(TABS, selector, "flex-direction")).toBe("column");
    expect(value(TABS, selector, "flex")).toBe("1");
    expect(value(TABS, selector, "min-height")).toBe("0");
    // A bare `.kapi-tabpanel--fill` rule with `display` would show every inactive panel.
    expect(
      read(TABS).filter((r) => r.selector.includes("kapi-tabpanel--fill") && !r.selector.includes("[hidden]"))
    ).toEqual([]);
  });
});

describe("a filling table has a floor", () => {
  const TABLE = "components/data/KapiTable.css";

  it("the row area never goes below the floor, five tap targets unless `minHeight` says otherwise", () => {
    const selector = ".kapi .kapi-table-shell--fill > .kapi-tablewrap";
    expect(value(TABLE, selector, "min-height")).toBe(
      "var(--kapi-table-fill-min, calc(var(--kapi-tap) * 5))"
    );
    // Still the part that takes the height and scrolls.
    expect(value(TABLE, selector, "flex")).toBe("1 1 0");
    expect(value(TABLE, selector, "overflow")).toBe("auto");
  });

  it("the shell picks that floor up through its minimum content, and still fills its parent", () => {
    expect(value(TABLE, ".kapi .kapi-table-shell--fill", "min-height")).toBe("min-content");
    expect(value(TABLE, ".kapi .kapi-table-shell--fill", "height")).toBe("100%");
  });

  it("cards on a phone flow with the page: no floor there", () => {
    expect(
      value(
        TABLE,
        ".kapi .kapi-table-shell--cards.kapi-table-shell--fill > .kapi-tablewrap",
        "min-height",
        "@media (max-width: 575px)"
      )
    ).toBe("0");
  });
});

describe("cards in one row end at the same height", () => {
  const GRID = "components/layout/gridSpan.css";
  const CARD = "components/layout/KapiCard.css";

  it("a column whose only child is a card or a stat stretches it", () => {
    const column = ".kapi .kapi-col:has(> :is(.kapi-panelcard, .kapi-statcard):only-child)";
    expect(value(GRID, column, "display")).toBe("flex");
    expect(value(GRID, column, "flex-direction")).toBe("column");
    expect(value(GRID, ".kapi .kapi-col > :is(.kapi-panelcard, .kapi-statcard):only-child", "flex")).toBe(
      "1 1 auto"
    );
  });

  it("any other column stays a block: inline children would stack in a flex column", () => {
    expect(rule(GRID, ".kapi .kapi-col")?.props.has("display")).toBe(false);
  });

  it("a header without actions is as tall as one with a small action", () => {
    // Only where cards sit side by side: on a phone they stack and the floor would only add height.
    const wide = read(CARD).filter((r) => r.context.includes("min-width: 769px"));
    const floor = (selector: string) =>
      wide.find((r) => r.selector === selector)?.props.get("min-height")?.value;
    expect(floor(".kapi .kapi-panelcard__head")).toBe("var(--kapi-ctl-h-sm)");
    expect(floor(".kapi .kapi-panelcard--flush > .kapi-panelcard__head")).toBe(
      "calc(var(--kapi-ctl-h-sm) + 2 * var(--kapi-space-7) + 1px)"
    );
    expect(value(CARD, ".kapi .kapi-panelcard__head", "min-height")).toBeUndefined();
    // The flush floor adds exactly this head's padding and line.
    expect(value(CARD, ".kapi .kapi-panelcard--flush > .kapi-panelcard__head", "padding")).toBe(
      "var(--kapi-space-7) var(--kapi-space-lg)"
    );
  });
});

describe("KapiAppBar when the row does not fit", () => {
  const BAR = "components/layout/KapiAppBar.css";

  it("the search zone never goes below its trigger button", () => {
    expect(value(BAR, ".kapi .kapi-appbar__search", "min-width")).toBe("var(--kapi-tap)");
  });

  it("the end group can shrink, and its tools wrap at the end", () => {
    const group = read(BAR).filter((r) => r.selector === ".kapi .kapi-appbar__end");
    expect(group.some((r) => r.props.get("flex")?.value === "0 1 auto")).toBe(true);
    expect(group.some((r) => r.props.get("min-width")?.value === "0")).toBe(true);
    expect(group.some((r) => r.props.get("flex-wrap")?.value === "wrap")).toBe(true);
  });

  it("nav and search yield first, with the same factor, so their split is the one of always", () => {
    // `parseRules` skips custom properties: the factor is read from the source.
    expect(readFileSync(join(SRC, BAR), "utf8")).toMatch(/--kapi-appbar-yield: 1000000;/);
    expect(value(BAR, ".kapi .kapi-appbar__nav", "flex")).toBe("1 var(--kapi-appbar-yield) auto");
    expect(value(BAR, ".kapi .kapi-appbar__search", "flex")).toBe(
      "0 var(--kapi-appbar-yield) var(--kapi-appbar-search-width, 32rem)"
    );
  });

  it("leading and brand still keep their size", () => {
    expect(value(BAR, ".kapi .kapi-appbar__brand", "flex")).toBe("none");
  });
});

describe("KapiPageHeader inside the content of a frame", () => {
  const HEADER = "components/layout/KapiPageHeader.css";
  const inFrame = ":is(.kapi-frame__content *, .kapi-content *)";
  const atRest = ":not( .kapi-pageheader--collapsed, .kapi-pageheader--hero, .kapi-pageheader--plain )";
  const selector = `.kapi .kapi-pageheader${inFrame}${atRest}`;

  it("the default at rest adds no top padding, whatever the surface or the width", () => {
    expect(value(HEADER, selector, "padding-block")).toBe(
      "var(--kapi-pageheader-pad-top, 0px) calc(var(--kapi-pageheader-pad-y) - var(--kapi-space-2))"
    );
    expect(read(HEADER).filter((r) => /--inset/.test(r.selector))).toEqual([]);
  });

  it("stuck without collapsing spreads the same total, so sticking does not change the height", () => {
    expect(value(HEADER, `.kapi .kapi-pageheader--stuck${inFrame}${atRest}`, "padding-block")).toBe(
      "calc( (var(--kapi-pageheader-pad-top, 0px) + var(--kapi-pageheader-pad-y) - var(--kapi-space-2)) / 2 )"
    );
  });

  it("it wins by specificity over the base and the stuck band, not by order", () => {
    expect(rule(HEADER, selector)?.specificity).toEqual([0, 4, 0]);
    expect(rule(HEADER, ".kapi .kapi-pageheader")?.specificity).toEqual([0, 2, 0]);
  });

  it("outside a frame the default keeps its band padding", () => {
    expect(value(HEADER, ".kapi .kapi-pageheader", "padding")).toBe(
      "var(--kapi-pageheader-pad-y) var(--kapi-pageheader-pad-x, 0px)"
    );
  });
});
