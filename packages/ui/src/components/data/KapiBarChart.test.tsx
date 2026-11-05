import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiBarChart, type KapiBarChartSeries } from "./KapiBarChart";

const CATEGORIES = ["Marzo", "Abril", "Mayo"];
const DOS: KapiBarChartSeries[] = [
  { id: "insc", label: "Inscriptos", values: [120, 160, 140] },
  { id: "egr", label: "Egresados", values: [40, 35, 60] }
];

const render = (props: Partial<Parameters<typeof KapiBarChart>[0]> = {}) =>
  renderKapi(<KapiBarChart categories={CATEGORIES} series={DOS} title="Movimiento" {...props} />);

describe("KapiBarChart", () => {
  it("se anuncia con su título y no deja el grupo sin nombre", async () => {
    const { container } = render();
    expect(screen.getByRole("group", { name: "Movimiento" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("describe el plot para quien no lo ve, porque las barras son píxeles", () => {
    render();
    const plot = screen.getByRole("img");
    expect(plot).toHaveAccessibleName(/2 series en 3 categorías/);
    expect(plot).toHaveAccessibleName(/tabla/i);
  });

  it("trae leyenda cuando hay más de una serie: el color solo no dice cuál es cuál", () => {
    render();
    const legend = screen.getByRole("list");
    expect(within(legend).getAllByRole("listitem")).toHaveLength(2);
    expect(within(legend).getByText("Inscriptos")).toBeInTheDocument();
  });

  it("no pone leyenda con una sola serie: el título ya la nombra", () => {
    render({ series: [DOS[0]!] });
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("pinta cada serie con su slot de la paleta, en orden y sin ciclar", () => {
    const { container } = render();
    // El dato vive en la columna y lo hereda la barra: se mira donde se escribe.
    const bars = container.querySelectorAll<HTMLElement>(".kapi-barchart__slot");
    const slot = (el: HTMLElement) => el.style.getPropertyValue("--kapi-chart-slot");
    expect(slot(bars[0]!)).toBe("var(--kapi-series-1)");
    expect(slot(bars[1]!)).toBe("var(--kapi-series-2)");
    // Segunda categoría: vuelve al slot 1, no sigue contando.
    expect(slot(bars[2]!)).toBe("var(--kapi-series-1)");
  });

  it("da a cada barra el alto que le toca sobre el techo redondeado del eje", () => {
    const { container } = render({ series: [{ id: "a", label: "A", values: [50, 100] }] });
    const bars = container.querySelectorAll<HTMLElement>(".kapi-barchart__slot");
    // 100 con 4 pasos redondea el techo a 100, así que 50 es la mitad. El alto va como dato en
    // `--kapi-chart-y` y el CSS decide que eso sea un `height`.
    expect(bars[0]!.style.getPropertyValue("--kapi-chart-y")).toBe("50%");
    expect(bars[1]!.style.getPropertyValue("--kapi-chart-y")).toBe("100%");
  });

  it("cambia a la tabla y muestra los mismos valores, que es el canal que no depende del color", async () => {
    const { user } = render();
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    const table = screen.getByRole("table");
    expect(within(table).getByRole("columnheader", { name: "Marzo" })).toBeInTheDocument();
    expect(within(table).getByRole("rowheader", { name: /Inscriptos/ })).toBeInTheDocument();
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
    // Controlado: no cambia por su cuenta.
    expect(screen.getByRole("img")).toBeInTheDocument();
  });

  it("arranca en la vista que le pidan", () => {
    render({ defaultView: "table" });
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("no inventa un noveno color: corta en ocho series", () => {
    const nueve = Array.from({ length: 9 }, (_, i) => ({
      id: `s${i}`,
      label: `Serie ${i + 1}`,
      values: [10]
    }));
    const { container } = render({ categories: ["Una"], series: nueve });
    expect(container.querySelectorAll(".kapi-barchart__bar")).toHaveLength(8);
  });

  it("dice que no hay datos en vez de dibujar un eje vacío", () => {
    render({ series: [] });
    expect(screen.getByText("Sin datos para mostrar")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("completa con cero las categorías sin valor, en vez de correr las barras", () => {
    const { container } = render({ series: [{ id: "a", label: "A", values: [100] }] });
    const bars = container.querySelectorAll<HTMLElement>(".kapi-barchart__slot");
    expect(bars).toHaveLength(3);
    expect(bars[1]!.style.getPropertyValue("--kapi-chart-y")).toBe("0%");
  });

  it("la tabla muestra el valor EXACTO, no el abreviado del eje", async () => {
    const { user } = render({ series: [{ id: "a", label: "A", values: [1240, 1_240_000] }] });
    await user.click(screen.getByRole("radio", { name: "Tabla" }));
    const table = screen.getByRole("table");
    // El eje escribiría «1,2 k» y «1,2 M»: en la tabla eso sería perder el dato que vino a dar.
    expect(within(table).getByText("1240")).toBeInTheDocument();
    expect(within(table).getByText("1.240.000")).toBeInTheDocument();
    expect(within(table).queryByText(/k$|M$/)).toBeNull();
  });

  it("no le borra al consumidor su propio aria-labelledby cuando no hay título", () => {
    const { container } = renderKapi(
      <>
        <span id="afuera">Inscripciones</span>
        <KapiBarChart categories={CATEGORIES} series={DOS} aria-labelledby="afuera" />
      </>
    );
    expect(container.querySelector(".kapi-barchart")).toHaveAttribute("aria-labelledby", "afuera");
  });

  it("sobrevive a dos categorías con el mismo nombre sin repetir keys", () => {
    const { container } = render({ categories: ["Marzo", "Marzo"], series: [DOS[0]!] });
    expect(container.querySelectorAll(".kapi-barchart__group")).toHaveLength(2);
  });

  it("escribe el valor en todas mientras sean pocas barras", () => {
    // Una serie × 3 categorías = 3 barras: entran de sobra bajo el techo de 6.
    const { container } = render({ series: [DOS[0]!] });
    expect(container.querySelectorAll(".kapi-barchart__value")).toHaveLength(3);
  });

  it("pasando el techo escribe sólo la más alta, en vez de inundar el gráfico", () => {
    // 2 series × 4 categorías = 8 barras. Una etiqueta al lado de cada marca no se lee.
    const meses = ["Marzo", "Abril", "Mayo", "Junio"];
    const dos = [
      { id: "a", label: "A", values: [10, 20, 30, 40] },
      { id: "b", label: "B", values: [5, 6, 7, 8] }
    ];
    const { container } = render({ categories: meses, series: dos });
    const etiquetas = container.querySelectorAll(".kapi-barchart__value");
    expect(etiquetas).toHaveLength(1);
    expect(etiquetas[0]).toHaveTextContent("40");
  });

  it("respeta el modo que le pidan por encima del conteo", () => {
    const meses = ["Marzo", "Abril", "Mayo", "Junio"];
    const dos = [
      { id: "a", label: "A", values: [10, 20, 30, 40] },
      { id: "b", label: "B", values: [5, 6, 7, 8] }
    ];
    expect(
      render({ categories: meses, series: dos, values: "all" }).container.querySelectorAll(
        ".kapi-barchart__value"
      )
    ).toHaveLength(8);
    expect(
      render({ categories: meses, series: dos, values: "none" }).container.querySelectorAll(
        ".kapi-barchart__value"
      )
    ).toHaveLength(0);
  });

  it("apilado, el eje llega a la SUMA y no al mayor valor suelto", () => {
    const dos = [
      { id: "a", label: "A", values: [30] },
      { id: "b", label: "B", values: [10] }
    ];
    const { container } = render({ categories: ["Una"], series: dos, stacked: true });
    const slots = container.querySelectorAll<HTMLElement>(".kapi-barchart__slot");
    // Techo redondeado de 40 con 4 pasos = 40, así que 30 es el 75% y 10 el 25%.
    expect(slots[0]!.style.getPropertyValue("--kapi-chart-y")).toBe("75%");
    expect(slots[1]!.style.getPropertyValue("--kapi-chart-y")).toBe("25%");
  });

  it("apilado no escribe valores por defecto: una etiqueta por segmento se pisa", () => {
    const dos = [
      { id: "a", label: "A", values: [30] },
      { id: "b", label: "B", values: [10] }
    ];
    expect(
      render({ categories: ["Una"], series: dos, stacked: true }).container.querySelectorAll(
        ".kapi-barchart__value"
      )
    ).toHaveLength(0);
    // Pero se puede pedir.
    expect(
      render({
        categories: ["Una"],
        series: dos,
        stacked: true,
        values: "all"
      }).container.querySelectorAll(".kapi-barchart__value")
    ).toHaveLength(2);
  });

  it("apilado marca la clase modificadora, que es lo que el CSS engancha", () => {
    const { container } = render({ stacked: true });
    expect(container.querySelector(".kapi-barchart__bars--stacked")).not.toBeNull();
    // Y sin apilar no está: si la clase quedara siempre, el CSS de pila aplicaría de más.
    expect(render().container.querySelector(".kapi-barchart__bars--stacked")).toBeNull();
  });

  it("apilado lo dice en el nombre del plot, que es lo que se lee sin ver", () => {
    render({ stacked: true });
    expect(screen.getByRole("img")).toHaveAccessibleName(/apiladas/);
  });

  it("el tooltip muestra el valor EXACTO, no el abreviado del eje", async () => {
    // El eje y la etiqueta sobre la barra abrevian porque compiten por lugar; el tooltip muestra
    // un número a la vez y no compite con nada, así que ahí va completo. Esta prueba existe
    // porque la abreviatura ya se coló una vez al reescribir el componente.
    const { user, container } = render({ series: [{ id: "a", label: "A", values: [1380] }] });
    await user.hover(container.querySelector(".kapi-barchart__slot")!);
    // La burbuja es un `popover`, que jsdom no abre: se mira el nodo, que sí está y lleva el texto.
    const bubble = container.querySelector(".kapi-tip__bubble");
    expect(bubble).toHaveTextContent("A · Marzo: 1380");
    expect(bubble).not.toHaveTextContent("1,4 k");
  });

  it("acostado marca su clase, que es lo que el CSS engancha para dar vuelta los ejes", () => {
    const { container } = render({ horizontal: true });
    expect(container.querySelector(".kapi-barchart--horizontal")).not.toBeNull();
    expect(render().container.querySelector(".kapi-barchart--horizontal")).toBeNull();
  });

  it("ordena por el total de la categoría cuando se lo piden", () => {
    const { container } = render({
      categories: ["Baja", "Alta", "Media"],
      series: [{ id: "a", label: "A", values: [10, 90, 50] }],
      sort: "desc"
    });
    const cats = [...container.querySelectorAll(".kapi-barchart__cat")].map((n) => n.textContent);
    expect(cats).toEqual(["Alta", "Media", "Baja"]);
  });

  it("por defecto respeta el orden que vino: un eje de meses reordenado pierde el sentido", () => {
    const { container } = render({
      categories: ["Marzo", "Abril", "Mayo"],
      series: [{ id: "a", label: "A", values: [90, 10, 50] }]
    });
    const cats = [...container.querySelectorAll(".kapi-barchart__cat")].map((n) => n.textContent);
    expect(cats).toEqual(["Marzo", "Abril", "Mayo"]);
  });

  it("ordenar no desalinea los valores de su categoría", () => {
    const { container } = render({
      categories: ["Baja", "Alta"],
      series: [{ id: "a", label: "A", values: [10, 90] }],
      sort: "desc"
    });
    const slots = container.querySelectorAll<HTMLElement>(".kapi-barchart__slot");
    // Techo 90 redondeado a 100: la primera barra dibujada es la de 90.
    expect(slots[0]!.style.getPropertyValue("--kapi-chart-y")).toBe("90%");
    expect(slots[1]!.style.getPropertyValue("--kapi-chart-y")).toBe("10%");
  });

  describe("unit", () => {
    it("sin `unit`, el número sale pelado: es lo correcto para una cantidad", () => {
      const { container } = render({
        categories: ["Uruguay"],
        series: [{ id: "a", label: "Monto", values: [740100] }]
      });
      expect(container.querySelector(".kapi-barchart__ticklabel")?.textContent).toBe("0");
      expect(container.querySelector(".kapi-barchart__value")?.textContent).toBe("740,1 k");
    });

    it("con `unit`, el eje y la etiqueta de la marca la dicen los dos", () => {
      const { container } = render({
        categories: ["Uruguay"],
        series: [{ id: "a", label: "Monto", values: [740100] }],
        unit: (n) => `$ ${n}`
      });
      const ticks = [...container.querySelectorAll(".kapi-barchart__ticklabel")].map((n) => n.textContent);
      expect(ticks[0]).toBe("$ 0");
      expect(container.querySelector(".kapi-barchart__value")?.textContent).toBe("$ 740,1 k");
    });

    it("la unidad llega a la TABLA, que es donde el número se lee exacto y sin abreviar", async () => {
      const { container, user } = render({
        categories: ["Uruguay"],
        series: [{ id: "a", label: "Monto", values: [740100] }],
        unit: (n) => `$ ${n}`
      });
      await user.click(screen.getByRole("radio", { name: /tabla/i }));
      const celda = within(container.querySelector("table") as HTMLElement).getByRole("cell");
      // Abreviado en el eje («$ 740,1 k») y completo acá: la unidad es la misma, el formato no.
      expect(celda.textContent).toBe("$ 740.100");
    });

    it("la unidad va detrás del número si el consumidor lo escribe así", () => {
      const { container } = render({
        categories: ["Aprobación"],
        series: [{ id: "a", label: "Tasa", values: [87] }],
        unit: (n) => `${n} %`
      });
      expect(container.querySelector(".kapi-barchart__value")?.textContent).toBe("87 %");
    });
  });

  it("acepta className e id como cualquier componente del sistema", () => {
    const { container } = render({ className: "mio", id: "grafico" });
    const root = container.querySelector("#grafico");
    expect(root).toHaveClass("kapi-barchart", "mio");
  });
});

describe("KapiBarChart y RTL", () => {
  it("las categorías conservan el orden de los datos y el plot sigue la dirección del texto (se espeja)", () => {
    const { container } = render();
    container.setAttribute("dir", "rtl");
    // Sin `dir` propio: la grilla lógica pone la primera categoría en el inicio (la derecha en RTL).
    expect(container.querySelector(".kapi-barchart__plot")).not.toHaveAttribute("dir");
    const cats = [...container.querySelectorAll(".kapi-barchart__cat")].map((c) => c.textContent);
    expect(cats).toEqual(CATEGORIES);
  });
});
