import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLineChart, type KapiLineChartSeries } from "./KapiLineChart";

const MESES = ["Marzo", "Abril", "Mayo"];
const DOS: KapiLineChartSeries[] = [
  { id: "insc", label: "Inscriptos", values: [120, 160, 140] },
  { id: "egr", label: "Egresados", values: [40, 35, 60] }
];

const render = (props: Partial<Parameters<typeof KapiLineChart>[0]> = {}) =>
  renderKapi(<KapiLineChart categories={MESES} series={DOS} title="Tendencia" {...props} />);

describe("KapiLineChart", () => {
  it("se anuncia con su título y pasa axe", async () => {
    const { container } = render();
    expect(screen.getByRole("group", { name: "Tendencia" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("dibuja un trazo por serie, con el color de su slot", () => {
    const { container } = render();
    const paths = container.querySelectorAll<SVGPathElement>(".kapi-linechart__line");
    expect(paths).toHaveLength(2);
    // El color va como dato; que eso sea `stroke` o `fill` lo decide el CSS.
    expect(paths[0]!.style.getPropertyValue("--kapi-chart-slot")).toBe("var(--kapi-series-1)");
    expect(paths[1]!.style.getPropertyValue("--kapi-chart-slot")).toBe("var(--kapi-series-2)");
  });

  it("mantiene el ancho del trazo aunque el viewBox se estire", () => {
    const { container } = render();
    const path = container.querySelector(".kapi-linechart__line");
    // Sin esto, estirar el viewBox estiraría también el grosor y la línea saldría ovalada.
    expect(path).toHaveAttribute("vector-effect", "non-scaling-stroke");
  });

  it("pone un punto por dato, posicionado en porcentajes", () => {
    const { container } = render({ series: [DOS[0]!] });
    // La posición vive en el wrapper del tooltip, que es lo que la burbuja mide para ubicarse.
    const dots = container.querySelectorAll<HTMLElement>(".kapi-linechart__dotwrap");
    expect(dots).toHaveLength(3);
    expect(dots[0]!.style.getPropertyValue("--kapi-chart-x")).toBe("0%");
    expect(dots[2]!.style.getPropertyValue("--kapi-chart-x")).toBe("100%");
  });

  it("rellena el área sólo con una serie: dos rellenos encima se tapan", () => {
    const una = render({ series: [DOS[0]!], area: true });
    expect(una.container.querySelectorAll(".kapi-linechart__area")).toHaveLength(1);
    expect(una.container.querySelectorAll(".kapi-linechart__line")).toHaveLength(1);

    const dos = render({ area: true });
    // Con dos series el área se ignora y quedan sólo los dos trazos.
    expect(dos.container.querySelectorAll(".kapi-linechart__area")).toHaveLength(0);
    expect(dos.container.querySelectorAll(".kapi-linechart__line")).toHaveLength(2);
  });

  it("escribe el nombre de la serie en su extremo, que es donde aterriza el ojo", () => {
    const { container } = render();
    const labels = container.querySelectorAll(".kapi-linechart__endlabel");
    expect(labels).toHaveLength(2);
    expect(labels[0]).toHaveTextContent("Inscriptos");
  });

  it("con una sola serie no hay etiqueta de extremo ni leyenda: el título ya la nombra", () => {
    const { container } = render({ series: [DOS[0]!] });
    expect(container.querySelectorAll(".kapi-linechart__endlabel")).toHaveLength(0);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("deja de escribir el nombre en el extremo pasando las cuatro series", () => {
    const serie = (n: number) => ({ id: `s${n}`, label: `S${n}`, values: [10, 20, 30] });
    const cuatro = [1, 2, 3, 4].map(serie);
    expect(render({ series: cuatro }).container.querySelectorAll(".kapi-linechart__endlabel")).toHaveLength(
      4
    );
    // Con cinco los nombres se amontonan en el margen: queda la leyenda sola.
    expect(
      render({ series: [...cuatro, serie(5)] }).container.querySelectorAll(".kapi-linechart__endlabel")
    ).toHaveLength(0);
  });

  it("cambia a la tabla con los mismos valores, exactos", async () => {
    const { user } = render();
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    const table = screen.getByRole("table");
    expect(within(table).getByRole("columnheader", { name: "Abril" })).toBeInTheDocument();
    expect(within(table).getByText("160")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("la tabla también pasa axe", async () => {
    const { user, container } = render();
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    expect(await axe(container)).toHaveNoViolations();
  });

  it("avisa el cambio de vista y respeta al consumidor cuando la controla", async () => {
    const onViewChange = vi.fn();
    const { user } = render({ view: "chart", onViewChange });
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    expect(onViewChange).toHaveBeenCalledWith("table");
    expect(screen.getByRole("img")).toBeInTheDocument();
  });

  it("completa con cero la categoría sin valor en vez de cortar la línea", () => {
    const { container } = render({ series: [{ id: "a", label: "A", values: [100] }] });
    const dots = container.querySelectorAll<HTMLElement>(".kapi-linechart__dotwrap");
    expect(dots).toHaveLength(3);
    expect(dots[1]!.style.getPropertyValue("--kapi-chart-y")).toBe("0%");
  });

  it("dice que no hay datos en vez de dibujar un eje vacío", () => {
    render({ series: [] });
    expect(screen.getByText("Sin datos para mostrar")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("no inventa un noveno color: corta en ocho series", () => {
    const nueve = Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, label: `S${i}`, values: [10] }));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render({ categories: ["Una"], series: nueve });
    expect(container.querySelectorAll(".kapi-linechart__line")).toHaveLength(8);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("el tooltip muestra el valor EXACTO, no el abreviado del eje", async () => {
    const { user, container } = renderKapi(
      <KapiLineChart
        title="Tendencia"
        categories={["Marzo"]}
        series={[{ id: "a", label: "A", values: [1380] }]}
      />
    );
    await user.hover(container.querySelector(".kapi-linechart__dotwrap")!);
    // La burbuja es un `popover`, que jsdom no abre: se mira el nodo, que sí está y lleva el texto.
    const bubble = container.querySelector(".kapi-tip__bubble");
    expect(bubble).toHaveTextContent("A · Marzo: 1380");
    expect(bubble).not.toHaveTextContent("1,4 k");
  });

  it("`unit` llega al eje y al tooltip, con el mismo texto en los dos", () => {
    const { container } = render({
      categories: ["2025", "2026"],
      series: [{ id: "a", label: "Tasa", values: [0, 87] }],
      unit: (n) => `${n} %`
    });
    const ticks = [...container.querySelectorAll(".kapi-linechart__ticklabel")].map((n) => n.textContent);
    expect(ticks[0]).toBe("0 %");
    expect(container.innerHTML).toContain("87 %");
  });

  it("acepta className e id como cualquier componente del sistema", () => {
    const { container } = render({ className: "mio", id: "tendencia" });
    expect(container.querySelector("#tendencia")).toHaveClass("kapi-linechart", "mio");
  });
});

describe("KapiLineChart y RTL", () => {
  it("el plot (serie en el tiempo) queda de izquierda a derecha aunque la página sea RTL", () => {
    const { container } = render();
    container.setAttribute("dir", "rtl");
    expect(screen.getByRole("img", { name: /líneas/i })).toHaveAttribute("dir", "ltr");
    // Las categorías siguen en el orden de los datos: la primera a la izquierda, junto al primer punto.
    const cats = [...container.querySelectorAll(".kapi-linechart__cat")].map((c) => c.textContent);
    expect(cats).toEqual(MESES);
  });
});

describe("KapiLineChart: the table next to the chart", () => {
  it('with `view="both"` the summary points at the table below instead of asking to switch', () => {
    render({ view: "both" });
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Gráfico de líneas. 2 series en 3 categorías. Los valores están en la tabla que sigue."
    );
  });

  it("the default view keeps the summary that sends to the table view", () => {
    render();
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Gráfico de líneas. 2 series en 3 categorías. Cambia a la vista de tabla para leer los valores."
    );
  });
});
