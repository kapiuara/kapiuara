import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import type { KapiColumnPickerColumn, KapiColumnPickerItem } from "./columnFilterLogic";
import { KapiColumnPicker, type KapiColumnPickerProps } from "./KapiColumnPicker";

const COLUMNS: KapiColumnPickerColumn[] = [
  { key: "nombre", label: "Nombre", type: "text" },
  { key: "nota", label: "Nota", type: "number" },
  { key: "alta", label: "Alta", type: "date" },
  {
    key: "ciclo",
    label: "Ciclo lectivo",
    type: "options",
    options: ["2024", "2025", "2026", "2027"].map((value) => ({ value, label: value }))
  }
];
const setup = (defaultValue: KapiColumnPickerItem[], props: Partial<KapiColumnPickerProps> = {}) => {
  const onChange = vi.fn<(value: KapiColumnPickerItem[]) => void>();
  const view = renderKapi(
    <KapiColumnPicker columns={COLUMNS} defaultValue={defaultValue} onChange={onChange} {...props} />
  );
  return { ...view, onChange, user: userEvent.setup() };
};
const chip = (name: string) =>
  screen.getByRole("button", { name: (n) => n === name || n.startsWith(`${name}:`) });
const ALL = COLUMNS.map(({ key }) => ({ key }));

describe("KapiColumnPicker", () => {
  it("muestra cada columna en su orden, con su filtro escrito, y pasa axe", async () => {
    const { container } = setup([
      { key: "ciclo", filter: { values: ["2026", "2027"] } },
      { key: "nota", filter: { from: 4 } },
      { key: "nombre", filter: { op: "contains", value: "ana" } },
      { key: "alta", filter: { from: "2026-03-01", to: "2026-03-31" } },
      { key: "ya-no" }
    ]);
    const list = screen.getByRole("group", { name: "Columnas elegidas" });
    expect([...list.querySelectorAll("[data-field-key]")].map((c) => c.textContent)).toEqual([
      "Ciclo lectivo: 2026, 2027",
      "Nota: desde 4",
      'Nombre: contiene "ana"',
      "Alta: 1/3/26 – 31/3/26"
    ]);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("con muchas opciones el chip las cuenta, y un filtro vacío no se anuncia", () => {
    setup([
      { key: "ciclo", filter: { values: ["2024", "2025", "2026", "2027"] } },
      { key: "nota", filter: {} }
    ]);
    expect(chip("Ciclo lectivo")).toHaveTextContent("Ciclo lectivo: 4 elegidas");
    expect(chip("Nota")).toHaveTextContent(/^Nota$/);
  });

  it("agrega con el buscador, que sólo ofrece las que faltan", async () => {
    const { user, onChange } = setup([{ key: "nombre" }]);
    await user.click(screen.getByRole("combobox", { name: "Agregar columna" }));
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Nota",
      "Alta",
      "Ciclo lectivo"
    ]);
    await user.keyboard("ciclo");
    await user.click(screen.getByRole("option", { name: "Ciclo lectivo" }));
    expect(onChange).toHaveBeenLastCalledWith([{ key: "nombre" }, { key: "ciclo" }]);
  });

  it("quita una columna y el foco pasa a la vecina", async () => {
    const { user, onChange } = setup([{ key: "nombre" }, { key: "nota" }]);
    await user.click(screen.getByRole("button", { name: "Quitar Nombre" }));
    expect(onChange).toHaveBeenLastCalledWith([{ key: "nota" }]);
    expect(chip("Nota")).toHaveFocus();
  });

  it("texto: elige la comparación y escribe; «está vacío» no pide texto", async () => {
    const { user, onChange } = setup([{ key: "nombre" }]);
    await user.click(chip("Nombre"));
    await user.type(screen.getByRole("textbox", { name: "Texto" }), "ana");
    expect(onChange).toHaveBeenLastCalledWith([{ key: "nombre", filter: { op: "contains", value: "ana" } }]);
    await user.click(screen.getByRole("combobox", { name: "Cómo comparar" }));
    await user.click(screen.getByRole("option", { name: "está vacío" }));
    expect(screen.queryByRole("textbox", { name: "Texto" })).not.toBeInTheDocument();
    expect(chip("Nombre")).toHaveTextContent("Nombre: está vacío");
  });

  it("número: cada extremo es opcional y borrarlos quita el filtro", async () => {
    const { user, onChange } = setup([{ key: "nota" }]);
    await user.click(chip("Nota"));
    await user.type(screen.getByRole("spinbutton", { name: "Desde" }), "4");
    await user.type(screen.getByRole("spinbutton", { name: "Hasta" }), "7.5");
    expect(onChange).toHaveBeenLastCalledWith([{ key: "nota", filter: { from: 4, to: 7.5 } }]);
    await user.clear(screen.getByRole("spinbutton", { name: "Desde" }));
    await user.clear(screen.getByRole("spinbutton", { name: "Hasta" }));
    expect(onChange).toHaveBeenLastCalledWith([{ key: "nota" }]);
  });

  it("número y fecha: «está vacío» esconde el rango y volver lo quita", async () => {
    const { user, onChange } = setup([{ key: "nota", filter: { from: 4 } }]);
    await user.click(chip("Nota"));
    await user.click(screen.getByRole("combobox", { name: "Cómo comparar" }));
    await user.click(screen.getByRole("option", { name: "está vacío" }));
    expect(onChange).toHaveBeenLastCalledWith([{ key: "nota", filter: { op: "empty" } }]);
    expect(chip("Nota")).toHaveTextContent("Nota: está vacío");
    expect(screen.queryByRole("spinbutton", { name: "Desde" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("combobox", { name: "Cómo comparar" }));
    await user.click(screen.getByRole("option", { name: "está entre" }));
    expect(onChange).toHaveBeenLastCalledWith([{ key: "nota" }]);
  });

  it("número: «es distinto de» pide un solo número", async () => {
    const { user, onChange } = setup([{ key: "nota" }]);
    await user.click(chip("Nota"));
    await user.click(screen.getByRole("combobox", { name: "Cómo comparar" }));
    await user.click(screen.getByRole("option", { name: "es distinto de" }));
    expect(chip("Nota")).toHaveTextContent(/^Nota$/);
    await user.type(screen.getByRole("spinbutton", { name: "Número" }), "7.5");
    expect(onChange).toHaveBeenLastCalledWith([{ key: "nota", filter: { not: 7.5 } }]);
    expect(chip("Nota")).toHaveTextContent("Nota: es distinto de 7,5");
    expect(screen.queryByRole("spinbutton", { name: "Desde" })).not.toBeInTheDocument();
  });

  it("número: borrar el número no filtra, y volver a «está entre» saca el filtro", async () => {
    const { user, onChange } = setup([{ key: "nota", filter: { not: 7 } }]);
    await user.click(chip("Nota"));
    await user.clear(screen.getByRole("spinbutton", { name: "Número" }));
    expect(chip("Nota")).toHaveTextContent(/^Nota$/);
    await user.click(screen.getByRole("combobox", { name: "Cómo comparar" }));
    await user.click(screen.getByRole("option", { name: "está entre" }));
    expect(onChange).toHaveBeenLastCalledWith([{ key: "nota" }]);
    expect(screen.getByRole("spinbutton", { name: "Desde" })).toBeInTheDocument();
  });

  it("número: un rango guardado con `not` vacío se edita como rango", async () => {
    const { user, onChange } = setup([{ key: "nota", filter: { from: 1, to: 5, not: undefined } }]);
    await user.click(chip("Nota"));
    expect(screen.getByRole("spinbutton", { name: "Desde" })).toHaveValue(1);
    await user.clear(screen.getByRole("spinbutton", { name: "Hasta" }));
    expect(onChange.mock.lastCall![0]).toStrictEqual([{ key: "nota", filter: { from: 1 } }]);
  });

  it("un operador que esta versión no conoce no se escribe en el chip", () => {
    setup([{ key: "nombre", filter: { op: "otro", value: "ana" } as never }]);
    expect(chip("Nombre")).toHaveTextContent(/^Nombre$/);
  });

  it("las comillas del chip se cambian desde labels, y cada comparación se escribe", () => {
    setup([{ key: "nombre", filter: { op: "startsWith", value: "ana" } }], {
      labels: { quote: (text) => `"${text}"` }
    });
    expect(chip("Nombre")).toHaveTextContent('Nombre: empieza con "ana"');
  });

  it("fecha: emite el día como YYYY-MM-DD", async () => {
    const { user, onChange } = setup([{ key: "alta" }]);
    await user.click(chip("Alta"));
    await user.type(screen.getByRole("textbox", { name: "Desde" }), "05032026");
    await user.tab();
    expect(onChange).toHaveBeenLastCalledWith([{ key: "alta", filter: { from: "2026-03-05" } }]);
  });

  it("opciones: marca varias y «Quitar filtro» las suelta", async () => {
    const { user, onChange } = setup([{ key: "ciclo" }]);
    await user.click(chip("Ciclo lectivo"));
    await user.click(screen.getByRole("option", { name: "2026" }));
    await user.click(screen.getByRole("option", { name: "2027" }));
    expect(onChange).toHaveBeenLastCalledWith([{ key: "ciclo", filter: { values: ["2026", "2027"] } }]);
    await user.click(screen.getByRole("button", { name: "Quitar filtro" }));
    expect(onChange).toHaveBeenLastCalledWith([{ key: "ciclo" }]);
  });

  it("reordena con el teclado y el foco sigue a la columna", async () => {
    const { user, onChange } = setup(ALL);
    await user.click(chip("Nota"));
    await user.click(screen.getByRole("button", { name: "Mover después" }));
    expect(onChange.mock.lastCall![0].map((i) => i.key)).toEqual(["nombre", "alta", "nota", "ciclo"]);
    expect(chip("Nota")).toHaveFocus();
    expect(screen.getByText("Nota, lugar 3 de 4")).toBeInTheDocument();
  });

  it("`addPlacement`: al final, primero en su línea o sin dibujar", () => {
    const order = (placement: KapiColumnPickerProps["addPlacement"]) => {
      const { container, unmount } = setup(ALL.slice(0, 2), { addPlacement: placement });
      const root = container.querySelector(".kapi-colpicker")!;
      const add = screen.queryByRole("combobox", { name: "Agregar columna" });
      const at = add && [...root.children].findIndex((child) => child.contains(add));
      unmount();
      return at;
    };
    expect(order(undefined)).toBe(1);
    expect(order("start")).toBe(0);
    expect(order("none")).toBeNull();
  });

  describe("arrastre", () => {
    const original = document.elementFromPoint;
    afterEach(() => {
      document.elementFromPoint = original;
    });
    it("reordena al soltar y no abre el chip", () => {
      const { onChange } = setup(ALL);
      const list = screen.getByRole("group", { name: "Columnas elegidas" });
      document.elementFromPoint = () => list;
      const at = (x: number) => ({ pointerId: 1, pointerType: "mouse", button: 0, clientX: x, clientY: 50 });
      fireEvent.pointerDown(chip("Nombre"), at(0));
      fireEvent.pointerMove(window, at(50));
      fireEvent.pointerUp(window, at(50));
      fireEvent.click(chip("Nombre"));
      expect(onChange.mock.lastCall![0].map((i) => i.key)).toEqual(["nota", "alta", "ciclo", "nombre"]);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });
});
