import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiHeatmap, type KapiHeatmapProps } from "./KapiHeatmap";

const QUESTION =
  "¿Qué tan de acuerdo estás con que la plataforma de inscripción resultó clara, rápida y fácil de usar?";
const ROWS = [QUESTION, "Martes"];
const COLUMNS = ["Mañana", "Tarde", "Noche"];
const VALUES = [
  [10, 50, 90],
  [0, 30]
];

const render = (props: Partial<KapiHeatmapProps> = {}) =>
  renderKapi(<KapiHeatmap rows={ROWS} columns={COLUMNS} values={VALUES} title="Ocupación" {...props} />);

const cssVar = (el: Element | null, name: string) => (el as HTMLElement).style.getPropertyValue(name);

describe("KapiHeatmap: row labels", () => {
  it("writes the whole label and sets the width of its column from `labelWidth`", () => {
    const { container } = render({ labelWidth: 240 });
    expect(container.querySelector(".kapi-heatmap__rowhead")).toHaveTextContent(QUESTION);
    expect(cssVar(container.querySelector(".kapi-heatmap"), "--kapi-heatmap-rowhead")).toBe("240px");
    expect(
      cssVar(
        render({ labelWidth: "12rem" }).container.querySelector(".kapi-heatmap"),
        "--kapi-heatmap-rowhead"
      )
    ).toBe("12rem");
  });

  it("writes nothing on the root without the prop, and keeps the consumer style with it", () => {
    expect(render().container.querySelector(".kapi-heatmap")).not.toHaveAttribute("style");
    const root = render({ labelWidth: 200, style: { maxWidth: 500 } }).container.querySelector(
      ".kapi-heatmap"
    ) as HTMLElement;
    expect(root.style.maxWidth).toBe("500px");
  });
});

describe("KapiHeatmap: a value per row", () => {
  it("writes it at the end of each row, under its own heading", () => {
    const { container } = render({ rowValue: (row) => row.total });
    const values = [...container.querySelectorAll(".kapi-heatmap__rowvalue")].map((n) => n.textContent);
    expect(values).toEqual(["150", "30"]);
    expect(container.querySelector(".kapi-heatmap__rowvaluehead")).toHaveTextContent("Total");
    expect(container.querySelector(".kapi-heatmap__grid")).toHaveClass("kapi-heatmap__grid--rowvalue");
    // One per row, after its cells: the grid places by order.
    const grid = [...container.querySelector(".kapi-heatmap__grid")!.children];
    expect(grid.at(-1)).toHaveClass("kapi-heatmap__rowvalue");
    expect(grid).toHaveLength((COLUMNS.length + 2) * (ROWS.length + 1));
  });

  it("gives the row, its values and what they add up to", () => {
    const rowValue = vi.fn(() => "x");
    render({ rowValue });
    // «Martes» has two values of three columns: the hole neither adds nor counts.
    expect(rowValue).toHaveBeenCalledWith({
      index: 1,
      label: "Martes",
      values: [0, 30],
      total: 30,
      count: 2,
      average: 15
    });
  });

  it("is a column of the table as well, named by the app", async () => {
    const { user, container } = render({
      rowValue: (row) => (row.average === null ? "—" : `${row.average} prom.`),
      labels: { rowValue: "Promedio" },
      defaultView: "table"
    });
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("columnheader").at(-1)).toHaveTextContent("Promedio");
    const first = within(table).getAllByRole("row")[1]!;
    expect(within(first).getAllByRole("cell").at(-1)).toHaveTextContent("50 prom.");
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("radio", { name: "Mapa" }));
    expect(container.querySelector(".kapi-heatmap__rowvaluehead")).toHaveTextContent("Promedio");
  });

  it("without it the grid and the table are the ones of always", async () => {
    const { container, user } = render();
    expect(container.querySelector(".kapi-heatmap__rowvalue, .kapi-heatmap__rowvaluehead")).toBeNull();
    expect(container.querySelector(".kapi-heatmap__grid")).not.toHaveClass("kapi-heatmap__grid--rowvalue");
    expect(container.querySelector(".kapi-heatmap__grid")!.children).toHaveLength(
      (COLUMNS.length + 1) * (ROWS.length + 1)
    );
    const cells = container.querySelectorAll<HTMLElement>(".kapi-heatmap__cell");
    expect(cssVar(cells[2]!, "--kapi-chart-slot")).toBe("var(--kapi-seq-5)");
    expect(cells[5]).toHaveClass("kapi-heatmap__cell--empty");
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    expect(screen.getAllByRole("columnheader")).toHaveLength(COLUMNS.length + 1);
  });
});

describe("KapiHeatmap: the table next to the map", () => {
  it('draws the map and, below it, the table with `view="both"`, without the switch', async () => {
    const { container } = render({ view: "both", rowValue: (row) => row.total });
    const plot = screen.getByRole("img");
    const table = screen.getByRole("table");
    expect(plot.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(plot).toHaveAccessibleName(/tabla que sigue/);
    expect(screen.getByRole("list", { name: "Intensidad" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
