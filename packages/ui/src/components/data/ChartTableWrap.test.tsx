import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderKapi } from "../../test/renderKapi";
import { KapiBarChart } from "./KapiBarChart";
import { KapiHeatmap } from "./KapiHeatmap";

const width = (scroll: number) => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(scroll);
};
const charts = () => (
  <>
    <KapiBarChart
      view="table"
      categories={["Ene", "Feb"]}
      series={[{ id: "a", label: "Altas", values: [1, 2] }]}
    />
    <KapiHeatmap view="table" rows={["Lunes"]} columns={["8 h"]} values={[[3]]} />
  </>
);

describe("data table of a chart", () => {
  afterEach(() => vi.restoreAllMocks());

  it("takes the focus when it scrolls sideways", () => {
    width(500);
    renderKapi(charts());
    const groups = screen.getAllByRole("group", { name: "Tabla" });
    expect(groups).toHaveLength(2);
    for (const group of groups) expect(group).toHaveAttribute("tabindex", "0");
  });

  it("adds no keyboard stop when it fits", () => {
    width(300);
    renderKapi(charts());
    expect(screen.queryByRole("group", { name: "Tabla" })).toBeNull();
  });
});
