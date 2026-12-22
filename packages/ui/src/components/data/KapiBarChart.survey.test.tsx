import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiBarChart, type KapiBarChartProps, type KapiBarChartSeries } from "./KapiBarChart";

// Survey results: one question, a bar per option, and a long question as a category label.
const QUESTION =
  "¿Qué tan de acuerdo estás con que la plataforma de inscripción resultó clara, rápida y fácil de usar?";
const OPTIONS = [QUESTION, "Sí, siempre", "A veces"];
const ANSWERS: KapiBarChartSeries[] = [{ id: "r", label: "Respuestas", values: [128, 97, 80] }];
const TWO: KapiBarChartSeries[] = [
  { id: "a", label: "A", values: [30, 10] },
  { id: "b", label: "B", values: [10, 50] }
];

const render = (props: Partial<KapiBarChartProps> = {}) =>
  renderKapi(<KapiBarChart categories={OPTIONS} series={ANSWERS} title="Encuesta" horizontal {...props} />);

const cssVar = (el: Element | null, name: string) => (el as HTMLElement).style.getPropertyValue(name);
const share = (value: number, total: number) => `${value} · ${Math.round((value / total) * 100)} %`;

describe("KapiBarChart: category labels", () => {
  it("writes the whole label, however long: the sheet wraps it instead of cutting it", () => {
    const { container } = render();
    expect(container.querySelector(".kapi-barchart__cat")).toHaveTextContent(QUESTION);
  });

  it("sets the width of the label column from `labelWidth`, a number as px and a string as is", () => {
    const root = (props: Partial<KapiBarChartProps>) =>
      render(props).container.querySelector(".kapi-barchart");
    expect(cssVar(root({ labelWidth: 280 }), "--kapi-barchart-cat")).toBe("280px");
    expect(cssVar(root({ labelWidth: "18rem" }), "--kapi-barchart-cat")).toBe("18rem");
  });

  it("keeps the consumer style next to the label width, and writes nothing without the prop", () => {
    const withBoth = render({ labelWidth: 200, style: { maxWidth: 600 } }).container.querySelector(
      ".kapi-barchart"
    ) as HTMLElement;
    expect(withBoth.style.maxWidth).toBe("600px");
    expect(cssVar(withBoth, "--kapi-barchart-cat")).toBe("200px");
    expect(render().container.querySelector(".kapi-barchart")).not.toHaveAttribute("style");
  });
});

describe("KapiBarChart: value labels of a horizontal chart", () => {
  it("puts each value in a box over its whole track, which is what keeps it inside the plot", () => {
    const { container } = render();
    const boxes = container.querySelectorAll(".kapi-barchart__slot > .kapi-barchart__valuebox");
    expect(boxes).toHaveLength(3);
    expect(boxes[0]!.querySelector(".kapi-barchart__value")).toHaveTextContent("128");
    // The box is a sibling of the bar: inside it, it would be as wide as the bar and not the track.
    expect(container.querySelector(".kapi-barchart__bar .kapi-barchart__value")).toBeNull();
  });

  it("keeps the box in a stacked and in a diverging chart", () => {
    const stacked = render({ categories: ["X", "Y"], series: TWO, stacked: true, values: "all" }).container;
    expect(stacked.querySelectorAll(".kapi-barchart__valuebox")).toHaveLength(4);
    const diverging = render({
      categories: ["X", "Y"],
      series: TWO,
      diverging: true,
      values: "all"
    }).container;
    expect(diverging.querySelectorAll(".kapi-barchart__valuebox")).toHaveLength(4);
  });

  it("leaves a vertical chart as it was: the value inside its bar, without a box", () => {
    const { container } = render({ horizontal: false });
    expect(container.querySelector(".kapi-barchart__valuebox")).toBeNull();
    expect(container.querySelectorAll(".kapi-barchart__bar > .kapi-barchart__value")).toHaveLength(3);
  });
});

describe("KapiBarChart: formatValue", () => {
  it("writes a count and its share on the bar, with the series total in the context", () => {
    const { container } = render({ formatValue: (value, { seriesTotal }) => share(value, seriesTotal) });
    const labels = [...container.querySelectorAll(".kapi-barchart__value")].map((n) => n.textContent);
    expect(labels).toEqual(["128 · 42 %", "97 · 32 %", "80 · 26 %"]);
  });

  it("uses the same text in the tooltip and in the table", async () => {
    const { container, user } = render({
      formatValue: (value, { seriesTotal }) => share(value, seriesTotal)
    });
    await user.hover(container.querySelector(".kapi-barchart__slot")!);
    expect(container.querySelector(".kapi-tip__bubble")).toHaveTextContent(
      `Respuestas · ${QUESTION}: 128 · 42 %`
    );
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    const cells = within(screen.getByRole("table")).getAllByRole("cell");
    expect(cells.map((cell) => cell.textContent)).toEqual(["128 · 42 %", "97 · 32 %", "80 · 26 %"]);
  });

  it("tells the formatter where the value is, of which series and category, and both totals", () => {
    const formatValue = vi.fn(() => "x");
    render({ categories: ["X", "Y"], series: TWO, formatValue, values: "all" });
    // Second series, second category: 50 of a category total of 60 and a series total of 60.
    expect(formatValue).toHaveBeenCalledWith(50, {
      place: "label",
      categoryIndex: 1,
      category: "Y",
      seriesIndex: 1,
      series: TWO[1],
      total: 60,
      seriesTotal: 60
    });
    expect(formatValue).toHaveBeenCalledWith(30, expect.objectContaining({ place: "tooltip", total: 40 }));
  });

  it("accepts a node, and leaves the axis to `unit`", () => {
    const { container } = render({
      formatValue: (value) => <strong>{value}</strong>,
      unit: (n) => `${n} u`
    });
    expect(container.querySelector(".kapi-barchart__value strong")).toHaveTextContent("128");
    expect(container.querySelector(".kapi-barchart__ticklabel")).toHaveTextContent("0 u");
  });

  it("does not move the bars of a diverging chart", () => {
    const likert = { categories: ["X", "Y"], series: TWO, diverging: true } as const;
    const geometry = (container: HTMLElement) =>
      [...container.querySelectorAll(".kapi-barchart__slot")].map(
        (el) => `${cssVar(el, "--kapi-chart-x")} ${cssVar(el, "--kapi-chart-y")}`
      );
    // Axis from -40 to 60: «A» grows from the center towards the start, «B» towards the end.
    const plain = geometry(render(likert).container);
    expect(plain).toEqual(["10% 30%", "40% 10%", "30% 10%", "40% 50%"]);
    expect(
      geometry(render({ ...likert, formatValue: () => "x", labelWidth: 300, values: "all" }).container)
    ).toEqual(plain);
  });
});

describe("KapiBarChart: text from the app", () => {
  it("names the value axis when the app gives a name, and draws nothing without one", () => {
    const { container } = render({ axisLabel: "Cantidad de respuestas" });
    const label = container.querySelector(".kapi-barchart__axislabel");
    expect(label).toHaveTextContent("Cantidad de respuestas");
    expect(label).toHaveAttribute("data-slot", "barChart-axislabel");
    expect(render().container.querySelector(".kapi-barchart__axislabel")).toBeNull();
  });

  it("takes every string of the frame from `labels`", async () => {
    const labels = {
      chartView: "Chart",
      tableView: "Table",
      view: "Data view",
      series: "Option",
      empty: "Nothing yet"
    };
    const { user } = render({ labels });
    expect(screen.getByRole("radiogroup", { name: "Data view" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Chart" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Table" }));
    expect(screen.getByRole("columnheader", { name: "Option" })).toBeInTheDocument();
    render({ labels, series: [] });
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });
});

describe("KapiBarChart: the table next to the chart", () => {
  it('draws the plot and, below it, the table with `view="both"`', async () => {
    const { container } = render({ view: "both" });
    const plot = screen.getByRole("img");
    const table = screen.getByRole("table");
    expect(plot.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(table).getByText("128")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("drops the view switch, which has nothing left to switch, and says where the values are", () => {
    render({ defaultView: "both" });
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByRole("group", { name: "Encuesta" })).toBeInTheDocument();
    const plot = screen.getByRole("img");
    expect(plot).toHaveAccessibleName(/1 series en 3 categorías/);
    expect(plot).toHaveAccessibleName(/tabla que sigue/);
    expect(plot).not.toHaveAccessibleName(/Cambia/);
  });

  it("keeps the legend with the plot, before the table", () => {
    const { container } = render({ categories: ["X", "Y"], series: TWO, view: "both" });
    const legend = container.querySelector(".kapi-barchart__legend")!;
    const table = screen.getByRole("table");
    expect(legend.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("without it, the chart and the table still take turns", async () => {
    const { user } = render();
    expect(screen.queryByRole("table")).toBeNull();
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("KapiBarChart: tick labels at the edges", () => {
  const ticks = (container: HTMLElement) => [...container.querySelectorAll(".kapi-barchart__tick")];

  it("marks the first and the last tick of a horizontal axis, so their labels stay inside the plot", () => {
    const all = ticks(render().container);
    expect(all[0]).toHaveClass("kapi-barchart__tick--start");
    expect(all.at(-1)).toHaveClass("kapi-barchart__tick--end");
    expect(all[1]).not.toHaveClass("kapi-barchart__tick--start", "kapi-barchart__tick--end");
  });

  it("marks them in a diverging axis too, where the last tick is not the last child", () => {
    const all = ticks(render({ categories: ["X", "Y"], series: TWO, diverging: true }).container);
    expect(all[0]).toHaveClass("kapi-barchart__tick--start");
    expect(all.at(-1)).toHaveClass("kapi-barchart__tick--end");
  });

  it("does not mark a vertical axis: its labels sit beside the plot, not under its edges", () => {
    const all = ticks(render({ horizontal: false }).container);
    expect(all.some((tick) => /--start|--end/.test(tick.className))).toBe(false);
  });
});
