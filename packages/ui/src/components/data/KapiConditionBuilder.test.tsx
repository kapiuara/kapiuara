import { useState } from "react";
import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiConditionBuilder, type KapiConditionBuilderProps } from "./KapiConditionBuilder";
import type { KapiCondition, KapiConditionColumn } from "./conditionLogic";

const COLUMNS: KapiConditionColumn[] = [
  { key: "name", label: "Nombre", type: "text" },
  { key: "amount", label: "Importe", type: "number" },
  { key: "date", label: "Alta", type: "date" },
  { key: "site", label: "Sede", type: "options", options: [{ value: "mvd", label: "Montevideo" }] },
  { key: "active", label: "Activo", type: "boolean" }
];
const NAME: KapiCondition = { id: "a", join: "and", column: "name", op: "contains", value: "paz" };
const AMOUNT: KapiCondition = { id: "b", join: "and", column: "amount", op: "greater", value: 10 };

const setup = (start: KapiCondition[] = [], props: Partial<KapiConditionBuilderProps> = {}) => {
  const onChange = vi.fn();
  const Host = () => {
    const [value, setValue] = useState(start);
    return (
      <KapiConditionBuilder
        columns={COLUMNS}
        {...props}
        value={value}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
    );
  };
  return { onChange, ...renderKapi(<Host />) };
};
const row = (n: number) => within(screen.getByRole("group", { name: `Condición ${n}` }));
const last = (fn: ReturnType<typeof vi.fn>) => fn.mock.lastCall![0] as KapiCondition[];

describe("KapiConditionBuilder", () => {
  it("adds a condition, and the control of the value follows the column and the comparison", async () => {
    const { user, onChange, container } = setup();
    await user.click(screen.getByRole("button", { name: "Agregar condición" }));
    expect(last(onChange)).toEqual([{ id: "condition-1", join: "and", column: "name", op: "contains" }]);
    expect(row(1).getByText("Donde")).toBeInTheDocument();
    await user.type(row(1).getByRole("textbox", { name: "Valor" }), "paz");
    expect(last(onChange)[0]).toMatchObject({ value: "paz" });

    await user.click(row(1).getByRole("combobox", { name: "Columna" }));
    await user.click(await screen.findByRole("option", { name: "Importe" }));
    expect(last(onChange)[0]).toMatchObject({ column: "amount", op: "equals", value: undefined });

    await user.click(row(1).getByRole("combobox", { name: "Comparación" }));
    await user.click(await screen.findByRole("option", { name: "está entre" }));
    expect(row(1).getByRole("textbox", { name: "Desde" })).toBeInTheDocument();
    expect(row(1).getByRole("textbox", { name: "Hasta" })).toBeInTheDocument();

    await user.click(row(1).getByRole("combobox", { name: "Comparación" }));
    await user.click(await screen.findByRole("option", { name: "no está vacío" }));
    expect(row(1).queryByRole("textbox")).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("joins with 'o', reads it in words and marks the groups", async () => {
    const { user, onChange } = setup([NAME, AMOUNT, { ...AMOUNT, id: "c", op: "less", value: 50 }]);
    expect(
      screen.getByText(
        'Se ven las filas donde Nombre contiene "paz" y Importe es mayor que 10 y Importe es menor que 50.'
      )
    ).toBeInTheDocument();
    await user.click(row(2).getByRole("combobox", { name: "Unión con la anterior" }));
    await user.click(await screen.findByRole("option", { name: "o" }));
    expect(last(onChange).map((c) => c.join)).toEqual(["and", "or", "and"]);
    expect(
      screen.getByText(
        'Se ven las filas donde (Nombre contiene "paz" o Importe es mayor que 10) y Importe es menor que 50.'
      )
    ).toBeInTheDocument();
  });

  it("removing the head of a group does not glue the rest to the group above", async () => {
    const { user, onChange } = setup([NAME, AMOUNT, { ...AMOUNT, id: "c", join: "or" }]);
    await user.click(screen.getByRole("button", { name: "Quitar condición 2" }));
    expect(last(onChange).map((c) => [c.id, c.join])).toEqual([
      ["a", "and"],
      ["c", "and"]
    ]);
  });

  it("keeps what was written when the comparison goes through 'está vacío'", async () => {
    const { user, onChange } = setup([NAME]);
    for (const name of ["está vacío", "empieza con"]) {
      await user.click(row(1).getByRole("combobox", { name: "Comparación" }));
      await user.click(await screen.findByRole("option", { name }));
    }
    expect(last(onChange)[0]).toMatchObject({ op: "startsWith", value: "paz" });
  });

  it("a condition of a column that is gone stays, without a comparison, and can be pointed to another", async () => {
    const { user, onChange } = setup([{ ...NAME, column: "gone" }]);
    expect(row(1).queryByRole("combobox", { name: "Comparación" })).toBeNull();
    await user.click(row(1).getByRole("combobox", { name: "Columna" }));
    await user.click(await screen.findByRole("option", { name: "Activo" }));
    expect(last(onChange)[0]).toMatchObject({ column: "active", op: "isTrue" });
  });

  it("`max`, `summary={false}`, no columns and `disabled`", () => {
    const { unmount } = setup([NAME], { max: 1, summary: false });
    expect(screen.getByRole("button", { name: "Agregar condición" })).toBeDisabled();
    expect(screen.queryByText(/Se ven las filas/)).toBeNull();
    unmount();
    const empty = setup([], { columns: [] });
    expect(screen.getByRole("button", { name: "Agregar condición" })).toBeDisabled();
    empty.unmount();
    setup([NAME], { disabled: true });
    expect(row(1).getByRole("textbox", { name: "Valor" })).toBeDisabled();
  });
});
