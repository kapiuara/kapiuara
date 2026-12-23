import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiScatterChart, type KapiScatterSeries } from "./KapiScatterChart";

const SERIES: KapiScatterSeries[] = [
  {
    id: "ing",
    label: "Ingenierías",
    points: [
      { x: 10, y: 20, label: "Sistemas" },
      { x: 30, y: 55, label: "Civil" }
    ]
  },
  { id: "hum", label: "Humanidades", points: [{ x: 18, y: 40, label: "Letras" }] }
];

describe("KapiScatterChart", () => {
  it("dibuja un punto por dato, con su color de slot", () => {
    const { container } = renderKapi(<KapiScatterChart title="Dispersión" series={SERIES} />);
    expect(container.querySelectorAll(".kapi-scatterchart__dot")).toHaveLength(3);
  });

  it('el plot es `role="img"` con un resumen, como el resto de los gráficos', () => {
    const { getByRole } = renderKapi(<KapiScatterChart title="Dispersión" series={SERIES} />);
    expect(getByRole("img").getAttribute("aria-label")).toBeTruthy();
  });

  it("announces itself as a scatter chart, with a text the app can change", () => {
    const { getByRole, rerender } = renderKapi(<KapiScatterChart title="Dispersión" series={SERIES} />);
    expect(getByRole("img")).toHaveAccessibleName(/^Gráfico de dispersión\. /);
    rerender(
      <KapiScatterChart title="Dispersión" series={SERIES} labels={{ kindScatter: "Scatter plot" }} />
    );
    expect(getByRole("img")).toHaveAccessibleName(/^Scatter plot\. /);
  });

  it("la vista de tabla NO es opcional, y trae UNA FILA POR PUNTO con sus dos coordenadas", () => {
    const { getByRole, getAllByRole } = renderKapi(
      <KapiScatterChart
        title="Dispersión"
        series={SERIES}
        defaultView="table"
        xLabel="Alumnos"
        yLabel="Egresados"
      />
    );
    // Esto es lo que justifica `tableRows` en el marco: el modelo categoría × serie tendría que
    // tirar una de las dos coordenadas de cada punto.
    expect(getByRole("columnheader", { name: "Alumnos" })).toBeInTheDocument();
    expect(getByRole("columnheader", { name: "Egresados" })).toBeInTheDocument();
    expect(getAllByRole("row")).toHaveLength(4); // encabezado + 3 puntos
    expect(getByRole("rowheader", { name: /Sistemas/ })).toBeInTheDocument();
  });

  it("sin `label` en el punto, la fila se nombra con la serie y la posición", () => {
    const { getByRole } = renderKapi(
      <KapiScatterChart
        title="D"
        defaultView="table"
        series={[{ id: "a", label: "Serie", points: [{ x: 1, y: 2 }] }]}
      />
    );
    expect(getByRole("rowheader", { name: /Serie 1/ })).toBeInTheDocument();
  });

  it("la ventana NO arranca en cero cuando los datos están lejos del origen", () => {
    // Es la diferencia con las barras: forzar el cero aplastaría la nube contra una esquina. Antes
    // este test sólo miraba que existiera una cabecera de fila, o sea que no probaba NADA de la
    // ventana y pasaba igual si el eje arrancaba en cero; la aserción real vivía sólo en
    // `scatterLogic.test.ts`. Ahora mira las marcas que el componente realmente dibuja.
    const { container } = renderKapi(
      <KapiScatterChart
        title="Sueldos"
        series={[{ id: "a", label: "A", points: [{ x: 180000, y: 190000 }] }]}
      />
    );
    const marcas = [...container.querySelectorAll(".kapi-scatterchart__ticklabel")].map(
      (el) => el.textContent
    );
    expect(marcas.length).toBeGreaterThan(0);
    expect(marcas).not.toContain("0");
  });

  it("series de más se recortan a los slots de la paleta y avisan en desarrollo", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const muchas = Array.from({ length: 12 }, (_, i) => ({
      id: `s${i}`,
      label: `S${i}`,
      points: [{ x: i, y: i }]
    }));
    const { container } = renderKapi(<KapiScatterChart title="D" series={muchas} />);
    expect(container.querySelectorAll(".kapi-scatterchart__dot")).toHaveLength(8);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("sin series muestra el vacío y no una caja en blanco", () => {
    const { container } = renderKapi(<KapiScatterChart title="D" series={[]} />);
    expect(container.querySelector(".kapi-scatterchart__empty")).not.toBeNull();
  });

  it("una serie sin puntos tampoco rompe", () => {
    expect(() =>
      renderKapi(<KapiScatterChart title="D" series={[{ id: "a", label: "A", points: [] }]} />)
    ).not.toThrow();
  });

  it("dibuja marcas en los DOS ejes", () => {
    const { container } = renderKapi(<KapiScatterChart title="D" series={SERIES} />);
    expect(container.querySelectorAll(".kapi-scatterchart__ticky").length).toBeGreaterThan(1);
    expect(container.querySelectorAll(".kapi-scatterchart__tickx").length).toBeGreaterThan(1);
  });

  it("la vista se puede controlar desde afuera", () => {
    const onViewChange = vi.fn();
    const { container } = renderKapi(
      <KapiScatterChart title="D" series={SERIES} view="table" onViewChange={onViewChange} />
    );
    expect(container.querySelector(".kapi-scatterchart__table")).not.toBeNull();
    expect(container.querySelector(".kapi-scatterchart__dot")).toBeNull();
  });

  it("sin violaciones de accesibilidad, en gráfico y en tabla", async () => {
    const chart = renderKapi(<KapiScatterChart title="Dispersión" series={SERIES} />);
    expect(await axe(chart.container)).toHaveNoViolations();
    chart.unmount();

    const tabla = renderKapi(<KapiScatterChart title="Dispersión" series={SERIES} defaultView="table" />);
    expect(await axe(tabla.container)).toHaveNoViolations();
  });
});

describe("KapiScatterChart: the table next to the chart", () => {
  it('with `view="both"` the summary points at the table below instead of asking to switch', () => {
    const { getByRole } = renderKapi(<KapiScatterChart title="Dispersión" series={SERIES} view="both" />);
    expect(getByRole("table")).toBeInTheDocument();
    expect(getByRole("img")).toHaveAccessibleName(
      "Gráfico de dispersión. 2 series en 3 categorías. Los valores están en la tabla que sigue."
    );
  });

  it("the default view keeps the summary that sends to the table view", () => {
    const { getByRole } = renderKapi(<KapiScatterChart title="Dispersión" series={SERIES} />);
    expect(getByRole("img")).toHaveAccessibleName(
      "Gráfico de dispersión. 2 series en 3 categorías. Cambia a la vista de tabla para leer los valores."
    );
  });
});
