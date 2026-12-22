import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiBarChart, type KapiBarChartProps, type KapiBarChartSeries } from "./KapiBarChart";

const QUESTIONS = ["Claridad", "Utilidad"];
// Per question: [10, 20, 20, 30, 20] and [0, 10, 0, 50, 10].
const LIKERT: KapiBarChartSeries[] = [
  { id: "md", label: "Muy en desacuerdo", values: [10, 0] },
  { id: "d", label: "En desacuerdo", values: [20, 10] },
  { id: "n", label: "Ni de acuerdo ni en desacuerdo", values: [20, 0] },
  { id: "a", label: "De acuerdo", values: [30, 50] },
  { id: "ma", label: "Muy de acuerdo", values: [20, 10] }
];

const render = (props: Partial<KapiBarChartProps> = {}) =>
  renderKapi(<KapiBarChart categories={QUESTIONS} series={LIKERT} title="Encuesta" {...props} />);

const cssVar = (el: Element, name: string) => (el as HTMLElement).style.getPropertyValue(name);
const segments = (row: Element) =>
  [...row.querySelectorAll(".kapi-barchart__slot")].map((el) => ({
    slot: cssVar(el, "--kapi-chart-slot"),
    x: cssVar(el, "--kapi-chart-x"),
    size: cssVar(el, "--kapi-chart-y")
  }));
const rows = (container: HTMLElement) => [...container.querySelectorAll(".kapi-barchart__bars")];

describe("KapiBarChart diverging", () => {
  it("lays out a Likert row from the center: negatives to the start, positives to the end, neutral astride", () => {
    const { container } = render({ diverging: true });
    // Axis from -40 to 60: the center is at 40% and 1 unit is 1%.
    expect(segments(rows(container)[0]!)).toEqual([
      { slot: "var(--kapi-series-1)", x: "0%", size: "10%" },
      { slot: "var(--kapi-series-2)", x: "10%", size: "20%" },
      { slot: "var(--kapi-series-3)", x: "30%", size: "20%" },
      { slot: "var(--kapi-series-4)", x: "50%", size: "30%" },
      { slot: "var(--kapi-series-5)", x: "80%", size: "20%" }
    ]);
  });

  it("shares the center and the scale across rows, and skips the empty segments keeping each series color", () => {
    const { container } = render({ diverging: true });
    expect(segments(rows(container)[1]!)).toEqual([
      { slot: "var(--kapi-series-2)", x: "30%", size: "10%" },
      { slot: "var(--kapi-series-4)", x: "40%", size: "50%" },
      { slot: "var(--kapi-series-5)", x: "90%", size: "10%" }
    ]);
  });

  it("draws the center line where both sides meet", () => {
    const { container } = render({ diverging: true });
    const center = container.querySelector(".kapi-barchart__center");
    expect(center).not.toBeNull();
    expect(cssVar(center!, "--kapi-chart-y")).toBe("40%");
    expect(center).toHaveAttribute("data-slot", "barChart-center");
    expect(render().container.querySelector(".kapi-barchart__center")).toBeNull();
  });

  it("writes magnitudes on the axis, without a minus sign on the start side", () => {
    const { container } = render({ diverging: true, unit: (n) => `${n} %` });
    const ticks = [...container.querySelectorAll(".kapi-barchart__tick")];
    expect(ticks.map((el) => el.textContent)).toEqual(["40 %", "20 %", "0 %", "20 %", "40 %", "60 %"]);
    expect(ticks.map((el) => cssVar(el, "--kapi-chart-y"))).toEqual([
      "0%",
      "20%",
      "40%",
      "60%",
      "80%",
      "100%"
    ]);
  });

  it("implies stacked and horizontal", () => {
    const { container } = render({ diverging: true });
    expect(container.querySelector(".kapi-barchart")).toHaveClass(
      "kapi-barchart--horizontal",
      "kapi-barchart--diverging"
    );
    expect(container.querySelector(".kapi-barchart__bars--stacked")).not.toBeNull();
    expect(screen.getByRole("img")).toHaveAccessibleName(/apiladas/);
  });

  it("takes the named neutral series out of the halves", () => {
    const four: KapiBarChartSeries[] = [
      { id: "d", label: "En desacuerdo", values: [10] },
      { id: "a", label: "De acuerdo", values: [20] },
      { id: "ns", label: "No sabe", values: [20] }
    ];
    const { container } = render({ categories: ["Una"], series: four, diverging: { neutral: ["ns"] } });
    // Negative 10 + half of 20, positive 20 + half of 20: axis from -20 to 30, center at 40%.
    expect(segments(rows(container)[0]!)).toEqual([
      { slot: "var(--kapi-series-1)", x: "0%", size: "20%" },
      { slot: "var(--kapi-series-3)", x: "20%", size: "40%" },
      { slot: "var(--kapi-series-2)", x: "60%", size: "40%" }
    ]);
  });

  it("keeps the legend, the tooltip and the table view as they are", async () => {
    const { container, user } = render({ diverging: true });
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(5);
    await user.hover(container.querySelector(".kapi-barchart__slot")!);
    expect(container.querySelector(".kapi-tip__bubble")).toHaveTextContent(
      "Muy en desacuerdo · Claridad: 10"
    );

    const plain = render({ stacked: true, horizontal: true, defaultView: "table" });
    const diverging = render({ diverging: true, defaultView: "table" });
    const table = within(diverging.container).getByRole("table");
    expect(table.innerHTML).toBe(within(plain.container).getByRole("table").innerHTML);
    expect(within(table).getAllByRole("row")).toHaveLength(6);
  });

  it("has no axe violations", async () => {
    const { container } = render({ diverging: true });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("without `diverging`, a stacked horizontal chart renders exactly as before", () => {
    const { container } = render({ stacked: true, horizontal: true });
    const root = container.querySelector(".kapi-barchart")!;
    expect(root).toHaveClass("kapi-barchart--horizontal");
    expect(root).not.toHaveClass("kapi-barchart--diverging");
    // Axis to the largest sum (100), every segment as a share of it, all of them drawn, no start offset.
    expect(segments(rows(container)[0]!)).toEqual([
      { slot: "var(--kapi-series-1)", x: "", size: "10%" },
      { slot: "var(--kapi-series-2)", x: "", size: "20%" },
      { slot: "var(--kapi-series-3)", x: "", size: "20%" },
      { slot: "var(--kapi-series-4)", x: "", size: "30%" },
      { slot: "var(--kapi-series-5)", x: "", size: "20%" }
    ]);
    expect(segments(rows(container)[1]!).map((s) => s.size)).toEqual(["0%", "10%", "0%", "50%", "10%"]);
    const ticks = [...container.querySelectorAll(".kapi-barchart__tick")];
    expect(ticks.map((el) => el.textContent)).toEqual(["0", "25", "50", "75", "100"]);
    expect(ticks.map((el) => cssVar(el, "--kapi-chart-y"))).toEqual(["0%", "25%", "50%", "75%", "100%"]);
    expect(container.querySelector(".kapi-barchart__center")).toBeNull();
  });
});
