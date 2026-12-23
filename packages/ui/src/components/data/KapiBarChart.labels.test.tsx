import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { parseRules } from "../../../scripts/cssOrder.mjs";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiBarChart, type KapiBarChartProps, type KapiBarChartSeries } from "./KapiBarChart";

const SERIES: KapiBarChartSeries[] = [
  { id: "t", label: "Total", values: [62.5, 45, 0] },
  { id: "c", label: "Centro", values: [66.7, 45, 100] }
];
const render = (props: Partial<KapiBarChartProps> = {}) =>
  renderKapi(
    <KapiBarChart categories={["0", "5", "10"]} series={SERIES} title="Notas" horizontal {...props} />
  ).container;
const root = (container: HTMLElement) => container.querySelector(".kapi-barchart")!;
const room = (container: HTMLElement) => container.querySelector(".kapi-barchart__room");

/* jsdom does not lay out, so what the sheet does with these marks is read from the source; the
   geometry was measured in Chromium at 360 and 1280 px. */
const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiBarChart.css"), "utf8");
const css = parseRules(source);
const prop = (selector: string, name: string) =>
  css.findLast((rule) => rule.selector === selector && rule.props.has(name))?.props.get(name)?.value;

describe("KapiBarChart horizontal: a value never straddles the end of its bar", () => {
  it("reserves a room at the end of the plot as wide as its longest value, without measuring", async () => {
    const container = render({ values: "all", formatValue: (value) => `${value} % (25)` });
    expect(root(container)).toHaveClass("kapi-barchart--room");
    const texts = [...room(container)!.children].map((el) => el.getAttribute("data-text"));
    // One per different text, and only as an attribute: a second text node would be a second match
    // for whoever looks the value up.
    expect(texts).toEqual(["62.5 % (25)", "45 % (25)", "0 % (25)", "66.7 % (25)", "100 % (25)"]);
    expect(screen.getByText("62.5 % (25)")).toHaveClass("kapi-barchart__value");
    expect(room(container)).toHaveAttribute("aria-hidden", "true");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("makes room for a node too", () => {
    const container = render({ values: "all", formatValue: (value) => <b>{value}</b> });
    expect(room(container)!.querySelectorAll("b")).toHaveLength(6);
  });

  it("a formatter that draws nothing reserves nothing", () => {
    const container = render({ values: "all", formatValue: (value) => value > 50 && `${value} %` });
    const texts = [...room(container)!.children].map((el) => el.getAttribute("data-text"));
    expect(texts).toEqual(["62.5 %", "66.7 %", "100 %"]);
  });

  it("the room is a third of the plot at most, and a longer value wraps inside it", () => {
    const plot = ".kapi :is(.kapi-barchart--room, .kapi-barchart--fit) .kapi-barchart__plot";
    expect(prop(plot, "grid-template-columns")).toMatch(/fit-content\(33%\)$/);
    const value = ".kapi .kapi-barchart--room .kapi-barchart__value";
    expect(prop(value, "max-width")).toBe("calc(33cqi - var(--kapi-space-3))");
    expect(prop(value, "white-space")).toBe("normal");
  });

  it("lays the value after the whole bar: the gap does not give way over it", () => {
    const box = ".kapi .kapi-barchart--room .kapi-barchart__valuebox::before";
    expect(prop(box, "flex")).toBe("none");
    expect(prop(box, "width")).toBe("calc(var(--kapi-chart-y) + var(--kapi-space-3))");
  });

  it("thins the tick labels out when the room leaves a narrow axis, and always keeps both ends", () => {
    const context = (width: string) =>
      css.filter((rule) => rule.context === `@container (max-width: ${width})`).map((rule) => rule.selector);
    const tick = ".kapi .kapi-barchart--room .kapi-barchart__tick";
    expect(prop(".kapi .kapi-barchart--room .kapi-barchart__axis", "container-type")).toBe("inline-size");
    // With three labels the one in the middle fits, so it stays.
    expect(context("10rem")[0]?.replace(/\s+/g, " ")).toContain(
      ":nth-child(2):has(+ .kapi-barchart__tick--end)"
    );
    expect(context("6rem")).toEqual([
      `${tick}:not(.kapi-barchart__tick--start, .kapi-barchart__tick--end) .kapi-barchart__ticklabel`
    ]);
  });

  it.each<[string, Partial<KapiBarChartProps>]>([
    ["without values", { values: "none" }],
    ["stacked: the value goes inside its segment or is not written", { values: "all", stacked: true }],
    ["diverging: the same", { values: "all", diverging: true }],
    ["vertical: the value goes over the bar", { values: "all", horizontal: false }]
  ])("reserves nothing %s", (_name, props) => {
    const container = render(props);
    expect(room(container)).toBeNull();
    expect(root(container)).not.toHaveClass("kapi-barchart--room");
  });
});

describe("KapiBarChart horizontal: `fitLabels`", () => {
  it("fits the column to its longest label, never past `labelWidth`, the same for rows and axis", () => {
    const container = render({ fitLabels: true, labelWidth: 200, values: "none" });
    expect(root(container)).toHaveClass("kapi-barchart--fit");
    expect((root(container) as HTMLElement).style.getPropertyValue("--kapi-barchart-cat")).toBe("200px");
    expect(source).toMatch(
      /\.kapi-barchart--fit \{\s*--kapi-barchart-cattrack: fit-content\(min\(var\(--kapi-barchart-cat\), 50%\)\);/
    );
    // One grid for the whole plot: the rows are subgrids of it and the axis sits on its second track.
    const grid = ".kapi :is(.kapi-barchart--room, .kapi-barchart--fit)";
    expect(prop(`${grid} .kapi-barchart__group`, "grid-template-columns")).toBe("subgrid");
    expect(prop(`${grid} .kapi-barchart__axis`, "grid-column")).toBe("2 / 3");
  });

  it("is off by default and does nothing in a vertical chart", () => {
    expect(root(render())).not.toHaveClass("kapi-barchart--fit");
    expect(root(render({ fitLabels: true, horizontal: false }))).not.toHaveClass("kapi-barchart--fit");
  });
});
