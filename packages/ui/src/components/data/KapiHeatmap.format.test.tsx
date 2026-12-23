import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiHeatmap, type KapiHeatmapProps } from "./KapiHeatmap";

const render = (props: Partial<KapiHeatmapProps> = {}) =>
  renderKapi(
    <KapiHeatmap
      rows={["Lunes", "Martes"]}
      columns={["Mañana", "Tarde"]}
      values={[[14.8, 50], [0]]}
      title="Ocupación"
      {...props}
    />
  );
const received = (value: number) => `${value.toFixed(1).replace(".", ",")} %`;

describe("KapiHeatmap: formatValue", () => {
  it("writes the value as received in the cell, and nothing in a cell without data", () => {
    const { container } = render({ formatValue: received });
    const cells = [...container.querySelectorAll(".kapi-heatmap__cell")];
    expect(cells.map((cell) => cell.textContent)).toEqual(["14,8 %", "50,0 %", "0,0 %", ""]);
    expect(container.querySelector(".kapi-heatmap__value")).toHaveAttribute("data-slot", "heatmap-value");
    expect(container.querySelector(".kapi-heatmap__grid")).toHaveClass("kapi-heatmap__grid--values");
  });

  it("writes the same text in the tooltip and in the table", async () => {
    const { container, user } = render({ formatValue: received, view: "both" });
    const wraps = container.querySelectorAll(".kapi-heatmap__cellwrap");
    await user.hover(wraps[0]!);
    expect(container.querySelector(".kapi-tip__bubble")).toHaveTextContent("Lunes · Mañana: 14,8 %");
    const cells = within(screen.getByRole("table")).getAllByRole("cell");
    expect(cells.map((cell) => cell.textContent)).toEqual(["14,8 %", "50,0 %", "0,0 %", "sin dato"]);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("accepts a node, also in the tooltip", async () => {
    const { container, user } = render({ formatValue: (value) => <b>{value} pts</b> });
    await user.hover(container.querySelector(".kapi-heatmap__cellwrap")!);
    expect(container.querySelector(".kapi-tip__bubble")).toHaveTextContent("Lunes · Mañana: 14.8 pts");
    expect(container.querySelector(".kapi-heatmap__value b")).not.toBeNull();
  });

  it("says where the value is, and a `null` for the cell leaves it with its color alone", () => {
    const formatValue = vi.fn<NonNullable<KapiHeatmapProps["formatValue"]>>((value, { place }) =>
      place === "cell" ? null : received(value)
    );
    const { container } = render({ formatValue });
    expect(formatValue).toHaveBeenCalledWith(50, {
      place: "cell",
      rowIndex: 0,
      row: "Lunes",
      columnIndex: 1,
      column: "Tarde"
    });
    expect(formatValue).toHaveBeenCalledWith(50, expect.objectContaining({ place: "tooltip" }));
    expect(container.querySelector(".kapi-heatmap__value")).toBeNull();
  });

  it("without it the cells are empty boxes and the numbers are the ones of always", async () => {
    const { container, user } = render();
    expect(container.querySelector(".kapi-heatmap__value")).toBeNull();
    expect(container.querySelector(".kapi-heatmap__grid")).toHaveAttribute("class", "kapi-heatmap__grid");
    expect(container.querySelector(".kapi-heatmap__cell")!.childNodes).toHaveLength(0);
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    expect(screen.getAllByRole("cell")[0]).toHaveTextContent("14,8");
  });
});
