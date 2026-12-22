import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../scripts/cssOrder.mjs";

/* jsdom does not apply CSS, so the layout rules of the chart labels are checked in the source. The
   numbers they produce were measured once in Chromium (see the feature document, tanda-3 H3). */
const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path: string) => parseRules(readFileSync(join(SRC, path), "utf8"));

const BARS = read("components/data/KapiBarChart.css");
const HEAT = read("components/data/KapiHeatmap.css");
// The last rule that declares the property wins: a selector can be declared more than once.
const prop = (rules: ReturnType<typeof read>, selector: string, name: string) =>
  rules.findLast((r) => r.selector === selector && r.context === "" && r.props.has(name))?.props.get(name)
    ?.value;

const H = ".kapi .kapi-barchart--horizontal";

describe("horizontal bar chart: category labels", () => {
  it("wraps a long label inside its column instead of cutting it", () => {
    const cat = `${H} .kapi-barchart__cat`;
    expect(prop(BARS, cat, "white-space")).toBe("normal");
    expect(prop(BARS, cat, "overflow-wrap")).toBe("anywhere");
    expect(prop(BARS, cat, "overflow")).toBe("visible");
    // The row is as tall as its label: no fixed height on the label nor on the row.
    expect(prop(BARS, cat, "height")).toBe("auto");
  });

  it("caps the label column at half the chart, with the same length on its three sides", () => {
    // Padding and inset resolve a percentage against the whole chart; the label resolves it against
    // the plot area, which is what is left. Half of the chart is all of what is left.
    expect(prop(BARS, `${H} .kapi-barchart__plot`, "padding-inline")).toBe(
      "min(var(--kapi-barchart-cat), 50%) 0"
    );
    expect(prop(BARS, `${H} .kapi-barchart__axis`, "inset-inline")).toBe(
      "min(var(--kapi-barchart-cat), 50%) 0"
    );
    expect(prop(BARS, `${H} .kapi-barchart__cat`, "width")).toBe("min(var(--kapi-barchart-cat), 100%)");
    expect(prop(BARS, `${H} .kapi-barchart__cat`, "margin-inline-start")).toBe(
      "calc(min(var(--kapi-barchart-cat), 100%) * -1)"
    );
  });

  it("keeps the label of a vertical chart on one line with an ellipsis", () => {
    expect(prop(BARS, ".kapi .kapi-barchart__cat", "white-space")).toBe("nowrap");
    expect(prop(BARS, ".kapi .kapi-barchart__cat", "text-overflow")).toBe("ellipsis");
  });
});

describe("horizontal bar chart: value labels", () => {
  it("lays the value after its bar and lets the gap shrink, never the label", () => {
    const box = `${H} .kapi-barchart__valuebox`;
    expect(prop(BARS, box, "position")).toBe("absolute");
    expect(prop(BARS, box, "inset")).toBe("0");
    expect(prop(BARS, box, "display")).toBe("flex");
    // The spacer is as long as the bar plus the gap, and is the only thing that gives way.
    expect(prop(BARS, `${box}::before`, "flex")).toBe("0 1 calc(var(--kapi-chart-y) + var(--kapi-space-3))");
    expect(prop(BARS, `${H} .kapi-barchart__value`, "flex")).toBe("none");
    expect(prop(BARS, `${H} .kapi-barchart__value`, "position")).toBe("static");
  });

  it("centers the value of a segment inside it, and drops the one that does not fit", () => {
    const box = `${H} .kapi-barchart__bars--stacked .kapi-barchart__valuebox`;
    expect(prop(BARS, box, "justify-content")).toBe("center");
    // The spacer takes no width and the whole height: a value that does not fit beside it wraps to
    // a second line, which the box clips.
    expect(prop(BARS, box, "flex-wrap")).toBe("wrap");
    expect(prop(BARS, box, "overflow")).toBe("hidden");
    expect(prop(BARS, `${box}::before`, "flex")).toBe("none");
    expect(prop(BARS, `${box}::before`, "width")).toBe("0");
    expect(prop(BARS, `${box}::before`, "height")).toBe("100%");
  });

  it("writes the value with ink on the chart surface, in and out of the bar", () => {
    // No ink is picked per series color: the label carries the surface behind it, so it reads the
    // same over any bar. An on-solid `-fg` token would be white on that surface in the light theme.
    expect(prop(BARS, ".kapi .kapi-barchart__value", "background")).toBe("var(--kapi-chart-surface)");
    expect(prop(BARS, ".kapi .kapi-barchart__value", "color")).toBe("var(--kapi-ink-3)");
    const onSolid = [...BARS, ...HEAT].filter((r) => /-fg\)/.test(r.props.get("color")?.value ?? ""));
    expect(onSolid.map((r) => r.selector)).toEqual([]);
  });

  it("keeps the value of a vertical bar above it", () => {
    expect(prop(BARS, ".kapi .kapi-barchart__value", "position")).toBe("absolute");
    expect(prop(BARS, ".kapi .kapi-barchart__value", "bottom")).toBe("calc(100% + var(--kapi-space-2))");
  });
});

describe("horizontal bar chart: table", () => {
  it("wraps the column headings, which are the long category labels, and only when laid down", () => {
    expect(prop(BARS, `${H} .kapi-barchart__table thead th`, "white-space")).toBe("normal");
    expect(prop(BARS, ".kapi .kapi-barchart__table th", "white-space")).toBe("nowrap");
  });
});

describe("horizontal bar chart: tick labels", () => {
  const label = `${H} .kapi-barchart__ticklabel`;

  it("centers a tick label on its line", () => {
    expect(prop(BARS, label, "transform")).toBe("translateX(calc(-50% * var(--kapi-inline-sign, 1)))");
  });

  it("aligns the first one to the start edge and the last one to the end edge, in both directions", () => {
    expect(prop(BARS, `${H} .kapi-barchart__tick--start .kapi-barchart__ticklabel`, "transform")).toBe(
      "none"
    );
    expect(prop(BARS, `${H} .kapi-barchart__tick--end .kapi-barchart__ticklabel`, "transform")).toBe(
      "translateX(calc(-100% * var(--kapi-inline-sign, 1)))"
    );
    // The last line is drawn inside the plot, not one pixel past it.
    expect(prop(BARS, `${H} .kapi-barchart__tick--end`, "inset-inline")).toBe("auto 0");
  });
});

describe("heatmap: row labels and row values", () => {
  it("wraps a long row label, and keeps the column headers on one line", () => {
    expect(prop(HEAT, ".kapi .kapi-heatmap__rowhead", "white-space")).toBe("normal");
    expect(prop(HEAT, ".kapi .kapi-heatmap__rowhead", "overflow-wrap")).toBe("anywhere");
    expect(prop(HEAT, ".kapi .kapi-heatmap__colhead", "white-space")).toBe("nowrap");
  });

  it("lets a cell grow with its row, from the same floor as always", () => {
    expect(prop(HEAT, ".kapi .kapi-heatmap__cell", "min-height")).toBe("var(--kapi-heatmap-cell)");
    expect(prop(HEAT, ".kapi .kapi-heatmap__cell", "height")).toBe("100%");
  });

  it("adds a column as wide as its content for the row value, only when there is one", () => {
    expect(prop(HEAT, ".kapi .kapi-heatmap__grid", "grid-template-columns")).not.toContain("max-content");
    expect(prop(HEAT, ".kapi .kapi-heatmap__grid--rowvalue", "grid-template-columns")).toMatch(
      /max-content$/
    );
    expect(prop(HEAT, ".kapi .kapi-heatmap__rowvalue", "white-space")).toBe("nowrap");
  });
});
