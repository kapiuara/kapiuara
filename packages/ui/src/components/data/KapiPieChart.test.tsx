import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPieChart, type KapiPieChartSlice } from "./KapiPieChart";

const TRES: KapiPieChartSlice[] = [
  { id: "act", label: "Activo", value: 50 },
  { id: "pas", label: "Pasivo", value: 30 },
  { id: "pat", label: "Patrimonio", value: 20 }
];

const render = (props: Partial<Parameters<typeof KapiPieChart>[0]> = {}) =>
  renderKapi(<KapiPieChart slices={TRES} title="Composición" {...props} />);

const slotOf = (el: Element) => (el as SVGElement).style.getPropertyValue("--kapi-chart-slot");
const norm = (s: string | null | undefined) => (s ?? "").replace(/\s/g, " ");

describe("KapiPieChart", () => {
  it("se anuncia con su título y pasa axe, en torta y en anillo", async () => {
    const { container, unmount } = render();
    expect(screen.getByRole("group", { name: "Composición" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    unmount();
    const donut = render({ variant: "donut" });
    expect(await axe(donut.container)).toHaveNoViolations();
  });

  it("describe el plot para quien no lo ve y manda a la tabla", () => {
    render();
    const plot = screen.getByRole("img");
    expect(plot).toHaveAccessibleName(/Gráfico de torta/);
    expect(plot).toHaveAccessibleName(/3 porciones/);
    expect(plot).toHaveAccessibleName(/tabla/i);
  });

  it("nombra el anillo como anillo", () => {
    render({ variant: "donut" });
    expect(screen.getByRole("img")).toHaveAccessibleName(/Gráfico de anillo/);
  });

  it("pinta cada porción con su slot de la paleta, en orden", () => {
    const { container } = render();
    const slices = container.querySelectorAll(".kapi-piechart__slice");
    expect(slices).toHaveLength(3);
    expect([...slices].map(slotOf)).toEqual([
      "var(--kapi-series-1)",
      "var(--kapi-series-2)",
      "var(--kapi-series-3)"
    ]);
    expect(slices[0]!.getAttribute("d")).toMatch(/^M50 50 L50 0 A50 50 0 0 1 /);
  });

  it("escribe el porcentaje de cada porción en la leyenda", () => {
    render();
    const legend = screen.getByRole("list");
    const items = within(legend).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(norm(items[0]!.textContent)).toBe("Activo50,0 %");
    expect(norm(items[2]!.textContent)).toBe("Patrimonio20,0 %");
  });

  it("la tabla trae valor y porcentaje de cada porción, con la unidad", () => {
    render({ defaultView: "table", unit: (n) => `$ ${n}` });
    const table = screen.getByRole("table");
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((th) => th.textContent);
    expect(headers).toEqual(["Porción", "Valor", "Porcentaje"]);
    const row = within(table).getByRole("row", { name: /Pasivo/ });
    const cells = within(row).getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("$ 30");
    expect(norm(cells[1]!.textContent)).toBe("30,0 %");
  });

  it("los porcentajes suman 100 aunque cada uno redondee distinto", () => {
    render({
      defaultView: "table",
      slices: [
        { id: "a", label: "A", value: 1 },
        { id: "b", label: "B", value: 1 },
        { id: "c", label: "C", value: 1 }
      ]
    });
    const shares = screen
      .getAllByRole("row")
      .slice(1)
      .map((r) => norm(within(r).getAllByRole("cell")[1]!.textContent));
    expect(shares).toEqual(["33,4 %", "33,3 %", "33,3 %"]);
  });

  it("una porción en cero no se dibuja pero queda en la tabla con 0 %", () => {
    const slices = [...TRES, { id: "cero", label: "Sin saldo", value: 0 }];
    const { container, unmount } = render({ slices });
    expect(container.querySelectorAll(".kapi-piechart__slice")).toHaveLength(3);
    unmount();
    render({ slices, defaultView: "table" });
    const row = screen.getByRole("row", { name: /Sin saldo/ });
    expect(norm(within(row).getAllByRole("cell")[1]!.textContent)).toBe("0,0 %");
  });

  it("con todo en cero o sin porciones muestra el estado vacío", () => {
    const { unmount } = render({ slices: [{ id: "a", label: "A", value: 0 }] });
    expect(screen.getByText("Sin datos para mostrar")).toBeInTheDocument();
    unmount();
    render({ slices: [] });
    expect(screen.getByText("Sin datos para mostrar")).toBeInTheDocument();
  });

  it("de la novena porción en adelante las suma en «Otros», con el color neutro", () => {
    const muchas = Array.from({ length: 10 }, (_, i) => ({ id: `s${i}`, label: `S${i}`, value: 10 }));
    const { container } = render({ slices: muchas });
    const slices = container.querySelectorAll(".kapi-piechart__slice");
    expect(slices).toHaveLength(9);
    expect(slotOf(slices[8]!)).toBe("var(--kapi-muted)");
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(norm(items[8]!.textContent)).toBe("Otros20,0 %");
  });

  it("el anillo muestra el total en el centro, con la unidad", () => {
    const { container } = render({ variant: "donut", unit: (n) => `$ ${n}` });
    const center = container.querySelector(".kapi-piechart__center");
    expect(center).not.toBeNull();
    expect(center).toHaveTextContent("$ 100");
    expect(center).toHaveTextContent("Total");
    // El agujero: la porción es un segmento de anillo, no una cuña desde el centro.
    expect(container.querySelector(".kapi-piechart__slice")!.getAttribute("d")).not.toMatch(/^M50 50/);
  });

  it("`center` reemplaza el contenido del centro y `null` lo saca", () => {
    const { container, unmount } = render({ variant: "donut", center: "Al 31/12" });
    expect(container.querySelector(".kapi-piechart__center")).toHaveTextContent("Al 31/12");
    unmount();
    const sin = render({ variant: "donut", center: null });
    expect(sin.container.querySelector(".kapi-piechart__center")).toBeNull();
  });

  it("la torta no tiene centro", () => {
    const { container } = render();
    expect(container.querySelector(".kapi-piechart__center")).toBeNull();
  });

  it("los textos se pisan con `labels`", () => {
    const muchas = Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, label: `S${i}`, value: 1 }));
    render({ slices: muchas, labels: { other: "Resto" } });
    expect(screen.getByText("Resto")).toBeInTheDocument();
  });

  it("reenvía className y atributos nativos a la raíz", () => {
    const { container } = render({ className: "mia", id: "torta" });
    const root = container.querySelector(".kapi-piechart")!;
    expect(root).toHaveClass("mia");
    expect(root.id).toBe("torta");
  });
});

describe("KapiPieChart: the table next to the chart", () => {
  it('with `view="both"` the summary points at the table below instead of asking to switch', () => {
    render({ view: "both" });
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Gráfico de torta. 3 porciones. Los valores y los porcentajes están en la tabla que sigue."
    );
  });

  it("the default view keeps the summary that sends to the table view", () => {
    render();
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Gráfico de torta. 3 porciones. Cambia a la vista de tabla para leer los valores y los porcentajes."
    );
  });

  it("the summary under `both` can be translated on its own", () => {
    render({ view: "both", labels: { pieSummaryInline: "{slices} slices. Values are in the table below." } });
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Gráfico de torta. 3 slices. Values are in the table below."
    );
  });
});
