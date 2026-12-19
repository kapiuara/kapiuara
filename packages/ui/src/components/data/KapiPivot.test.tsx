import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiPivot, type KapiPivotProps } from "./KapiPivot";
import type { KapiPivotValue } from "./pivotLogic";

const DATA = [
  { sede: "Norte", anio: 2025, tipo: "Regular", cantidad: 3 },
  { sede: "Norte", anio: 2026, tipo: "Libre", cantidad: 2 },
  { sede: "Centro", anio: 2025, tipo: "Regular", cantidad: 5 },
  { sede: "Norte", anio: 2025, tipo: "Libre", cantidad: 1 }
];
const BASE: KapiPivotValue = {
  rows: ["sede", "tipo"],
  columns: ["anio"],
  measures: ["cantidad"],
  filters: {}
};
const setup = (props: Partial<KapiPivotProps> = {}) => {
  const onChange = vi.fn<(value: KapiPivotValue) => void>();
  const view = renderKapi(
    <KapiPivot
      data={DATA}
      dimensions={[
        { key: "sede", label: "Sede" },
        { key: "anio", label: "Año" },
        { key: "tipo", label: "Tipo" }
      ]}
      measures={[{ key: "cantidad", label: "Cantidad" }]}
      defaultValue={BASE}
      onChange={onChange}
      {...props}
    />
  );
  return { ...view, onChange, user: userEvent.setup() };
};
const zone = (name: string) => screen.getByRole("group", { name });
const chip = (zoneName: string, field: string) =>
  within(zone(zoneName)).getByRole("button", { name: (n) => n === field || n.startsWith(`${field}:`) });
const tableText = () =>
  within(screen.getByRole("table"))
    .getAllByRole("row")
    .map((row) => [...row.children].map((cell) => cell.textContent));

describe("KapiPivot · tabla", () => {
  it("agrupa el encabezado, muestra subtotales y el total, y pasa axe", async () => {
    const { container } = setup();
    expect(tableText()).toEqual([
      ["Sede / Tipo", "2025", "2026"],
      ["Cantidad", "Cantidad"],
      ["Centro", "5", "0"],
      ["Norte", "4", "2"],
      ["Total", "9", "2"]
    ]);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("abre y cierra una fila, y todas juntas", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Abrir Norte" }));
    expect(tableText().map((r) => r[0])).toEqual([
      "Sede / Tipo",
      "Cantidad",
      "Centro",
      "Norte",
      "Libre",
      "Regular",
      "Total"
    ]);
    expect(screen.getByRole("button", { name: "Cerrar Norte" })).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("button", { name: "Abrir todo" }));
    expect(tableText()).toHaveLength(8);
    await user.click(screen.getByRole("button", { name: "Cerrar todo" }));
    expect(tableText()).toHaveLength(5);
  });

  it("usa el formato de la medida y le pasa el resultado a las acciones", () => {
    setup({
      measures: [{ key: "cantidad", label: "Monto", format: (n) => `$${n}` }],
      toolbarActions: (result) => <span>{result.totals.join("+")}</span>
    });
    expect(screen.getByText("9+2")).toBeInTheDocument();
    expect(tableText().at(-1)).toEqual(["Total", "$9", "$2"]);
  });

  it("distingue que no haya datos de que falte una medida", () => {
    const { unmount } = setup({ data: [], emptyMessage: "Nada por acá" });
    expect(screen.getByText("Nada por acá")).toBeInTheDocument();
    unmount();
    setup({ defaultValue: { ...BASE, measures: [] } });
    expect(screen.getByText("Agrega una medida para ver los números.")).toBeInTheDocument();
  });

  it("recorta las columnas que pasan el máximo y lo avisa", () => {
    setup({ maxColumns: 1 });
    expect(screen.getByText(/Se muestran 1 de 2 columnas/)).toBeInTheDocument();
    expect(tableText()[0]).toEqual(["Sede / Tipo", "2025"]);
  });

  it("con miles de filas dibuja sólo una ventana, y el total es el de todas", () => {
    const data = Array.from({ length: 5000 }, (_, i) => ({ sede: i, cantidad: 1 }));
    setup({ data, defaultValue: { ...BASE, rows: ["sede"], columns: [] } });
    expect(tableText().length).toBeLessThan(100);
    expect(screen.getByRole("table")).toHaveAttribute("aria-rowcount", "5002");
    expect(tableText().at(-1)).toEqual(["Total", "5000"]);
  });

  it("una clave vieja en value no rompe nada", () => {
    setup({
      value: {
        rows: ["sede", "ya-no"],
        columns: ["nada"],
        measures: ["cantidad", "x"],
        filters: { z: ["1"] }
      }
    });
    expect(tableText().at(-1)).toEqual(["Total", "11"]);
    expect(within(zone("Filas")).queryByText("ya-no")).not.toBeInTheDocument();
  });
});

describe("KapiPivot · ordenar y esconder los campos", () => {
  const first = () => tableText()[2]![0];

  it("tocar una medida ordena las filas por esa columna, al revés y sin orden", async () => {
    const { user, onChange } = setup();
    const button = () => within(screen.getByRole("table")).getAllByRole("button", { name: "Cantidad" })[1]!;
    const sort = { by: "measure", key: "cantidad", column: ["2026"] };
    await user.click(button());
    expect(onChange).toHaveBeenLastCalledWith({ ...BASE, sort: { ...sort, direction: "desc" } });
    expect(first()).toBe("Norte");
    expect(button().closest("th")).toHaveAttribute("aria-sort", "descending");
    await user.click(button());
    expect(onChange).toHaveBeenLastCalledWith({ ...BASE, sort: { ...sort, direction: "asc" } });
    expect(first()).toBe("Centro");
    await user.click(button());
    expect(onChange.mock.lastCall![0]).not.toHaveProperty("sort");
    expect(button().closest("th")).toHaveAttribute("aria-sort", "none");
  });

  it("tocar una dimensión la da vuelta, con la flecha anunciada en el encabezado", async () => {
    const { user, container } = setup();
    const button = within(screen.getByRole("table")).getByRole("button", { name: "Sede" });
    expect(button.closest("th")).toHaveAttribute("aria-sort", "ascending");
    await user.click(button);
    expect(first()).toBe("Norte");
    expect(button.closest("th")).toHaveAttribute("aria-sort", "descending");
    expect(await axe(container)).toHaveNoViolations();
    await user.click(button);
    expect(first()).toBe("Centro");
  });

  it("esconde y muestra los campos, y la tabla sigue con sus filtros", async () => {
    const onFieldsOpenChange = vi.fn();
    const { user } = setup({
      defaultValue: { ...BASE, filters: { tipo: ["Libre"] } },
      onFieldsOpenChange
    });
    await user.click(screen.getByRole("button", { name: "Esconder campos" }));
    expect(onFieldsOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("group", { name: "Filas" })).not.toBeInTheDocument();
    expect(tableText().at(-1)).toEqual(["Total", "1", "2"]);
    const show = screen.getByRole("button", { name: "Mostrar campos" });
    expect(show).toHaveAttribute("aria-expanded", "false");
    expect(show).toHaveFocus();
    await user.click(show);
    expect(zone("Filas")).toBeInTheDocument();
  });

  it("puede empezar con los campos escondidos", () => {
    setup({ defaultFieldsOpen: false });
    expect(screen.queryByRole("group", { name: "Campos" })).not.toBeInTheDocument();
  });
});

describe("KapiPivot · campos sin arrastrar", () => {
  it("el botón + agrega a una zona; la que ya lo tiene queda apagada", async () => {
    const { user, onChange } = setup();
    await user.click(screen.getByRole("button", { name: "Agregar Sede a…" }));
    expect(screen.getByRole("menuitem", { name: "Filas" })).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByRole("menuitem", { name: "Columnas" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...BASE, columns: ["anio", "sede"] });
    expect(screen.getByText("Sede en Columnas, lugar 2 de 2")).toBeInTheDocument();
    expect(chip("Filas", "Sede")).toBeInTheDocument();
  });

  it("una medida sólo se puede agregar a Medidas", async () => {
    const { user } = setup({ defaultValue: { ...BASE, measures: [] } });
    await user.click(screen.getByRole("button", { name: "Agregar Cantidad a…" }));
    expect(screen.getAllByRole("menuitem").map((i) => i.textContent)).toEqual(["Medidas"]);
  });

  it("desde el chip se reordena y se pasa de zona, y el foco sigue al campo", async () => {
    const { user, onChange } = setup();
    chip("Filas", "Tipo").focus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("button", { name: "Mover antes" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...BASE, rows: ["tipo", "sede"] });
    expect(chip("Filas", "Tipo")).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByRole("button", { name: "Pasar a Columnas" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...BASE, rows: ["sede"], columns: ["anio", "tipo"] });
    expect(chip("Columnas", "Tipo")).toHaveFocus();
  });

  it("al quitar un campo el foco pasa al vecino, o a la zona si quedó vacía", async () => {
    const { user, onChange } = setup();
    await user.click(screen.getByRole("button", { name: "Quitar Sede de Filas" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...BASE, rows: ["tipo"] });
    expect(chip("Filas", "Tipo")).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Quitar Tipo de Filas" }));
    expect(zone("Filas")).toHaveFocus();
  });

  it("el buscador de campos ignora acentos", async () => {
    const { user } = setup();
    await user.type(screen.getByRole("searchbox", { name: "Buscar campo…" }), "ano");
    expect(within(zone("Campos")).getAllByRole("button", { name: /Agregar/ })).toHaveLength(1);
    await user.type(screen.getByRole("searchbox", { name: "Buscar campo…" }), "zzz");
    expect(screen.getByText("Ningún campo coincide")).toBeInTheDocument();
  });
});

describe("KapiPivot · filtros", () => {
  it("elegir valores filtra la tabla y el chip los muestra; sin ninguno, vuelven todos", async () => {
    const { user, onChange } = setup({ defaultValue: { ...BASE, filters: { tipo: [] } } });
    expect(chip("Filtros", "Tipo")).toHaveTextContent("Tipo: todos");
    await user.click(chip("Filtros", "Tipo"));
    const panel = screen.getByRole("dialog", { name: "Tipo" });
    await user.click(within(panel).getByRole("option", { name: "Libre" }));
    expect(onChange).toHaveBeenLastCalledWith({ ...BASE, filters: { tipo: ["Libre"] } });
    expect(tableText().at(-1)).toEqual(["Total", "1", "2"]);
    expect(chip("Filtros", "Tipo")).toHaveTextContent("Tipo: Libre (1 de 2)");
    await user.click(within(panel).getByRole("option", { name: "Libre" }));
    expect(tableText().at(-1)).toEqual(["Total", "9", "2"]);
  });
});

it("un filtro guardado que no está en los datos no cuenta más que el total", () => {
  setup({ data: [], defaultValue: { ...BASE, filters: { tipo: ["Libre"] } } });
  expect(chip("Filtros", "Tipo")).toHaveTextContent("Tipo: Libre (1 de 1)");
});

describe("KapiPivot · arrastre", () => {
  const original = document.elementFromPoint;
  afterEach(() => {
    document.elementFromPoint = original;
  });
  const drag = (
    from: HTMLElement,
    to: HTMLElement,
    pointerType = "mouse",
    end = "pointerUp" as "pointerUp" | "pointerCancel"
  ) => {
    document.elementFromPoint = () => to;
    const at = (clientX: number, clientY: number) => ({
      pointerId: 1,
      pointerType,
      button: 0,
      clientX,
      clientY
    });
    fireEvent.pointerDown(from, at(0, 0));
    fireEvent.pointerMove(window, at(50, 50));
    fireEvent[end](window, at(50, 50));
  };
  const field = (name: string) => within(zone("Campos")).getByText(name);

  it("un campo del panel cae en la zona; una medida no entra en Filas", () => {
    const { onChange } = setup({ defaultValue: { ...BASE, rows: [] } });
    drag(field("Cantidad"), zone("Filas"));
    expect(onChange).not.toHaveBeenCalled();
    drag(field("Sede"), zone("Filas"));
    expect(onChange).toHaveBeenLastCalledWith({ ...BASE, rows: ["sede"] });
  });

  it("de una zona a otra sale de la primera", () => {
    const { onChange } = setup();
    drag(chip("Filas", "Sede"), zone("Filtros"));
    expect(onChange).toHaveBeenLastCalledWith({ ...BASE, rows: ["tipo"], filters: { sede: [] } });
  });

  it("cancelar o soltar afuera no cambia nada", () => {
    const { onChange } = setup();
    drag(chip("Filas", "Sede"), zone("Columnas"), "mouse", "pointerCancel");
    drag(chip("Filas", "Sede"), document.body);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("con el dedo sólo arrastra el asa, así el resto scrollea", () => {
    const { onChange } = setup();
    const sede = chip("Filas", "Sede");
    drag(sede, zone("Columnas"), "touch");
    expect(onChange).not.toHaveBeenCalled();
    drag(sede.parentElement!.querySelector<HTMLElement>("[data-field-grip]")!, zone("Columnas"), "touch");
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
