import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiBarChart, type KapiBarChartProps, type KapiBarChartSeries } from "./KapiBarChart";

// Rounded shares: the first row adds up to 100.1.
const SCALE: KapiBarChartSeries[] = [
  { id: "1", label: "Muy en desacuerdo", values: [33.4, 20] },
  { id: "2", label: "Neutral", values: [33.4, 30] },
  { id: "3", label: "Muy de acuerdo", values: [33.3, 50] }
];
const render = (props: Partial<KapiBarChartProps> = {}) =>
  renderKapi(<KapiBarChart categories={["Web", "Sede"]} series={SCALE} title="Encuesta" {...props} />)
    .container;

const cssVar = (el: Element, name: string) => (el as HTMLElement).style.getPropertyValue(name);
const all = (root: Element, selector: string) => [...root.querySelectorAll(selector)];
const ticks = (root: Element) => all(root, ".kapi-barchart__ticklabel").map((el) => el.textContent);
const rows = (root: Element) =>
  all(root, ".kapi-barchart__bars").map((row) =>
    all(row, ".kapi-barchart__slot").map((el) => ({
      x: parseFloat(cssVar(el, "--kapi-chart-x")) || 0,
      size: parseFloat(cssVar(el, "--kapi-chart-y"))
    }))
  );
const sum = (row: { size: number }[]) => row.reduce((total, { size }) => total + size, 0);
const colors = (root: Element, selector: string) =>
  all(root, selector).map((el) => cssVar(el, "--kapi-chart-slot"));

describe("KapiBarChart: `max`", () => {
  it.each([{}, { horizontal: true }])("ends the axis of a stacked chart where the app says (%o)", (props) => {
    const root = render({ stacked: true, max: 100, ...props });
    expect(ticks(root)).toEqual(["0", "25", "50", "75", "100"]);
    // The row of 100.1 is cut at the end of the plot; the other one is not touched.
    expect(sum(rows(root)[0]!)).toBeCloseTo(100, 6);
    expect(rows(root)[0]![2]!.size).toBeCloseTo(33.2, 6);
    expect(rows(root)[1]!.map(({ size }) => size)).toEqual([20, 30, 50]);
  });

  it("without it the same rows still get the rounded axis of always", () => {
    expect(ticks(render({ stacked: true }))).toEqual(["0", "50", "100", "150"]);
  });

  it("does not draw a segment that starts past the end", () => {
    const root = render({ stacked: true, horizontal: true, max: 50 });
    expect(rows(root)[0]!.map(({ size }) => size)).toEqual([66.8, 33.2]);
  });

  it("cuts a grouped bar at the end and keeps its real value in the text", () => {
    const root = render({ max: 40, values: "all" });
    expect(rows(root)[1]!.map(({ size }) => size)).toEqual([50, 75, 100]);
    expect(all(root, ".kapi-barchart__value").at(-1)).toHaveTextContent("50");
  });

  it("ends both sides of a diverging chart at the same value, and cuts what goes past it", () => {
    const root = render({ diverging: true, max: 40, tickCount: 2 });
    expect(ticks(root)).toEqual(["40", "20", "0", "20", "40"]);
    expect(cssVar(root.querySelector(".kapi-barchart__center")!, "--kapi-chart-y")).toBe("50%");
    for (const row of rows(root))
      for (const { x, size } of row) expect(x + size).toBeLessThanOrEqual(100 + 1e-6);
    // «Sede»: half of the neutral (15) plus 50 is 65, so the last segment goes from 15 to 40.
    const last = rows(root)[1]!.at(-1)!;
    expect(last.x).toBeCloseTo(68.75, 6);
    expect(last.size).toBeCloseTo(31.25, 6);
  });

  it("writes the end even when it is not a round step, without crowding the step before it", () => {
    expect(ticks(render({ max: 70 }))).toEqual(["0", "20", "40", "60", "70"]);
    expect(ticks(render({ max: 62 }))).toEqual(["0", "20", "40", "62"]);
  });

  it.each([0, -5, NaN, Infinity])("ignores an end that is not one (%s)", (max) => {
    expect(ticks(render({ stacked: true, max }))).toEqual(["0", "50", "100", "150"]);
  });
});

describe('KapiBarChart: `palette="ordinal"`', () => {
  it("paints bars, legend and table with the same ramp, in the order of the series", async () => {
    const root = render({ palette: "ordinal", stacked: true, view: "both" });
    const bars = colors(root, ".kapi-barchart__bars:first-child .kapi-barchart__slot").slice(0, 3);
    expect(new Set(bars).size).toBe(3);
    expect(bars.join()).not.toContain("--kapi-series-");
    expect(colors(root, ".kapi-barchart__legend .kapi-barchart__swatch")).toEqual(bars);
    expect(colors(root, ".kapi-barchart__table .kapi-barchart__swatch")).toEqual(bars);
    expect(await axe(root)).toHaveNoViolations();
  });

  it("keeps the color of each series in a diverging row without some of them", () => {
    const series = SCALE.map((s, i) => (i === 0 ? { ...s, values: [10, 0] } : s));
    const root = render({ palette: "ordinal", diverging: true, series });
    const [full, short] = all(root, ".kapi-barchart__bars").map((row) => colors(row, ".kapi-barchart__slot"));
    expect(short).toEqual(full!.slice(1));
  });

  it("without it the colors are the categorical slots, on every mark", () => {
    const slots = ["var(--kapi-series-1)", "var(--kapi-series-2)", "var(--kapi-series-3)"];
    const root = render({ stacked: true, view: "both" });
    expect(colors(root, ".kapi-barchart__slot")).toEqual([...slots, ...slots]);
    expect(colors(root, ".kapi-barchart__swatch")).toEqual([...slots, ...slots]);
    // The ids of `useId` are the only thing that changes from one render to the next.
    const markup = (el: HTMLElement) => el.innerHTML.replace(/_r_\w+_/g, "id");
    const explicit = render({ stacked: true, view: "both", palette: "categorical", max: undefined });
    expect(markup(root)).toBe(markup(explicit));
  });
});
