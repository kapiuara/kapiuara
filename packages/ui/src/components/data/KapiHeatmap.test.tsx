import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiHeatmap } from "./KapiHeatmap";

const FILAS = ["Lunes", "Martes"];
const COLUMNAS = ["Mañana", "Tarde", "Noche"];
const VALORES = [
  [10, 50, 100],
  [0, 25, 75]
];

const render = (props: Partial<Parameters<typeof KapiHeatmap>[0]> = {}) =>
  renderKapi(<KapiHeatmap rows={FILAS} columns={COLUMNAS} values={VALORES} title="Ocupación" {...props} />);

describe("KapiHeatmap", () => {
  it("se anuncia con su título y pasa axe", async () => {
    const { container } = render();
    expect(screen.getByRole("group", { name: "Ocupación" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("dibuja una celda por cruce y las pinta con el paso de la rampa", () => {
    const { container } = render();
    const cells = container.querySelectorAll<HTMLElement>(".kapi-heatmap__cell");
    expect(cells).toHaveLength(6);
    const paso = (el: HTMLElement) => el.style.getPropertyValue("--kapi-chart-slot");
    // Máximo 100 en 5 pasos: 10 cae en el 1 y 100 en el 5.
    expect(paso(cells[0]!)).toBe("var(--kapi-seq-1)");
    expect(paso(cells[2]!)).toBe("var(--kapi-seq-5)");
  });

  it("un cero es un paso de verdad, no un hueco", () => {
    const { container } = render();
    const cells = container.querySelectorAll<HTMLElement>(".kapi-heatmap__cell");
    // La segunda fila arranca en 0: paso 1, no celda vacía.
    expect(cells[3]!.style.getPropertyValue("--kapi-chart-slot")).toBe("var(--kapi-seq-1)");
    expect(cells[3]).not.toHaveClass("kapi-heatmap__cell--empty");
  });

  it("sin dato se dibuja distinto de un cero: un cero es información y un hueco no", () => {
    const { container } = render({ values: [[10, 50], [0]] });
    const cells = container.querySelectorAll<HTMLElement>(".kapi-heatmap__cell");
    // Fila 1 columna 3 y fila 2 columnas 2 y 3 no tienen valor.
    expect(cells[2]).toHaveClass("kapi-heatmap__cell--empty");
    expect(cells[3]).not.toHaveClass("kapi-heatmap__cell--empty");
  });

  it("acepta un techo propio, que es lo que deja comparar dos mapas entre sí", () => {
    const { container } = render({ max: 1000 });
    const cells = container.querySelectorAll<HTMLElement>(".kapi-heatmap__cell");
    // Con techo 1000, el 100 ya no es el paso 5.
    expect(cells[2]!.style.getPropertyValue("--kapi-chart-slot")).toBe("var(--kapi-seq-1)");
  });

  it("trae leyenda con los rangos de cada paso, que es lo que hace legible la rampa", () => {
    render();
    const legend = screen.getByRole("list", { name: "Intensidad" });
    expect(within(legend).getAllByRole("listitem")).toHaveLength(5);
    expect(within(legend).getByText("0–20")).toBeInTheDocument();
  });

  it("cambia a la tabla con los valores exactos y marca los huecos", async () => {
    const { user } = render({
      values: [
        [1380, 50, 100],
        [0, 25, 75]
      ]
    });
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    const table = screen.getByRole("table");
    expect(within(table).getByText("1380")).toBeInTheDocument();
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

  it("dice que no hay datos en vez de dibujar una grilla vacía", () => {
    render({ rows: [], columns: [], values: [] });
    expect(screen.getByText("Sin datos para mostrar")).toBeInTheDocument();
  });

  it("acepta className e id como cualquier componente del sistema", () => {
    const { container } = render({ className: "mio", id: "mapa" });
    expect(container.querySelector("#mapa")).toHaveClass("kapi-heatmap", "mio");
  });
});
