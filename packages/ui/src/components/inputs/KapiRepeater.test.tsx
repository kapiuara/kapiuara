import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiInput } from "./KapiInput";
import { KapiRepeater, KapiRepeaterCell, KapiRepeaterTotal, type KapiRepeaterProps } from "./KapiRepeater";

type Line = { account: string; detail: string; amount: string };

const COLUMNS = [
  { id: "account", label: "Cuenta", width: "2fr" },
  { id: "detail", label: "Descripción" },
  { id: "amount", label: "Importe", width: 140 }
];
const LINES: Line[] = [
  { account: "1.1", detail: "Caja", amount: "100" },
  { account: "2.1", detail: "Banco", amount: "50" },
  { account: "3.1", detail: "Ventas", amount: "25" }
];
const blank = (): Line => ({ account: "", detail: "", amount: "" });
const sum = (rows: readonly Line[]) => rows.reduce((total, row) => total + (Number(row.amount) || 0), 0);

const Lines = (props: Partial<KapiRepeaterProps<Line>>) => (
  <KapiRepeater<Line>
    label="Imputaciones"
    columns={COLUMNS}
    defaultValue={LINES}
    createRow={blank}
    renderRow={(row, { update }) => (
      <>
        <KapiRepeaterCell column="account">
          <KapiInput value={row.account} onChange={(e) => update({ account: e.target.value })} />
        </KapiRepeaterCell>
        <KapiRepeaterCell column="detail">
          <KapiInput value={row.detail} onChange={(e) => update({ detail: e.target.value })} />
        </KapiRepeaterCell>
        <KapiRepeaterCell column="amount">
          <KapiInput value={row.amount} onChange={(e) => update({ amount: e.target.value })} />
        </KapiRepeaterCell>
      </>
    )}
    footer={(rows) => <KapiRepeaterTotal column="amount">{sum(rows)}</KapiRepeaterTotal>}
    {...props}
  />
);

const rows = () => screen.getAllByRole("group", { name: /^Fila \d+$/ });
const row = (n: number) => screen.getByRole("group", { name: `Fila ${n}` });
const field = (n: number, name: string) => within(row(n)).getByRole("textbox", { name });

describe("KapiRepeater", () => {
  it("names the group, each row and each field from the columns, with no axe violations", async () => {
    const { container } = renderKapi(<Lines help="Una fila por cuenta" />);
    const group = screen.getByRole("group", { name: "Imputaciones" });
    expect(group).toHaveAccessibleDescription("Una fila por cuenta");
    expect(rows()).toHaveLength(3);
    expect(field(2, "Cuenta")).toHaveValue("2.1");
    expect(field(2, "Descripción")).toHaveValue("Banco");
    expect(field(2, "Importe")).toHaveValue("50");
    // The header repeats the labels for the eye only: the fields are already named by them.
    const header = container.querySelector('[data-slot="repeater-header"]')!;
    expect(header).toHaveAttribute("aria-hidden", "true");
    expect(header).toHaveTextContent("CuentaDescripciónImporte");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("each remove button says which row it removes", () => {
    renderKapi(<Lines />);
    expect(screen.getByRole("button", { name: "Quitar fila 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar fila 3" })).toBeInTheDocument();
  });

  it("«Agregar fila» appends a row, moves focus to its first field and announces it", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Lines onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Agregar fila" }));
    expect(onChange).toHaveBeenLastCalledWith([...LINES, blank()]);
    expect(rows()).toHaveLength(4);
    expect(field(4, "Cuenta")).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Fila 4 agregada");
  });

  it("removing a row moves focus to the same position in the row that takes its place", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Lines onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Quitar fila 2" }));
    expect(onChange).toHaveBeenLastCalledWith([LINES[0], LINES[2]]);
    expect(rows()).toHaveLength(2);
    expect(field(2, "Cuenta")).toHaveValue("3.1");
    expect(screen.getByRole("button", { name: "Quitar fila 2" })).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Fila 2 quitada");
  });

  it("removing the last row moves focus to the previous one, and with none left to the add button", async () => {
    const { user } = renderKapi(<Lines />);
    await user.click(screen.getByRole("button", { name: "Quitar fila 3" }));
    expect(screen.getByRole("button", { name: "Quitar fila 2" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Quitar fila 2" }));
    await user.click(screen.getByRole("button", { name: "Quitar fila 1" }));
    expect(screen.queryAllByRole("group", { name: /^Fila/ })).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Agregar fila" })).toHaveFocus();
  });

  it("`update` patches one row and the footer follows the rows", async () => {
    const onChange = vi.fn();
    const { container, user } = renderKapi(<Lines onChange={onChange} />);
    const total = () => container.querySelector('[data-slot="repeater-total"]')!;
    expect(total()).toHaveTextContent("Total175");
    await user.type(field(1, "Importe"), "0");
    expect(onChange).toHaveBeenLastCalledWith([{ ...LINES[0], amount: "1000" }, LINES[1], LINES[2]]);
    expect(total()).toHaveTextContent("Total1075");
    // The row kept its DOM node: typing did not remount the field.
    expect(field(1, "Importe")).toHaveFocus();
  });

  it("`min` and `max` disable removing and adding at the limit", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Lines min={3} max={3} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Quitar fila 1" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Agregar fila" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Agregar fila" }));
    expect(onChange).not.toHaveBeenCalled();
    expect(rows()).toHaveLength(3);
  });

  it("Enter in the last field of the last row does not add a row by itself", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Lines onChange={onChange} />);
    await user.click(field(3, "Importe"));
    await user.keyboard("{Enter}");
    expect(onChange).not.toHaveBeenCalled();
    expect(rows()).toHaveLength(3);
  });

  it("with `addOnEnter`, Enter in the last field of the last row adds one; elsewhere it does not", async () => {
    const { user } = renderKapi(<Lines addOnEnter />);
    await user.click(field(3, "Cuenta"));
    await user.keyboard("{Enter}");
    expect(rows()).toHaveLength(3);
    await user.click(field(2, "Importe"));
    await user.keyboard("{Enter}");
    expect(rows()).toHaveLength(3);
    await user.click(field(3, "Importe"));
    await user.keyboard("{Enter}");
    expect(rows()).toHaveLength(4);
    expect(field(4, "Cuenta")).toHaveFocus();
  });

  it("controlled: the parent owns the rows", async () => {
    const Controlled = () => {
      const [value, setValue] = useState(LINES);
      return <Lines value={value} onChange={(next) => setValue(next.slice(0, 4))} defaultValue={undefined} />;
    };
    const { user } = renderKapi(<Controlled />);
    await user.click(screen.getByRole("button", { name: "Agregar fila" }));
    expect(rows()).toHaveLength(4);
    expect(field(4, "Cuenta")).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Agregar fila" }));
    expect(rows()).toHaveLength(4);
  });

  it("`getRowId` keys the rows: removing one keeps the others' DOM nodes", async () => {
    type Keyed = Line & { id: string };
    const keyed: Keyed[] = LINES.map((line, i) => ({ ...line, id: `k${i}` }));
    const { user } = renderKapi(
      <KapiRepeater<Keyed>
        label="Imputaciones"
        defaultValue={keyed}
        getRowId={(line) => line.id}
        createRow={() => ({ ...blank(), id: "new" })}
        renderRow={(line, { update, rowLabel }) => (
          <KapiInput
            aria-label={`Cuenta, ${rowLabel}`}
            value={line.account}
            onChange={(e) => update({ account: e.target.value })}
          />
        )}
      />
    );
    const third = screen.getByRole("textbox", { name: "Cuenta, Fila 3" });
    await user.click(screen.getByRole("button", { name: "Quitar fila 1" }));
    expect(screen.getByRole("textbox", { name: "Cuenta, Fila 2" })).toBe(third);
  });

  it("`disabled` turns off the fields and the add and remove buttons", () => {
    renderKapi(<Lines disabled />);
    expect(field(1, "Cuenta")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Quitar fila 1" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Agregar fila" })).toBeDisabled();
  });

  it("`error` marks the group and `errorAnnounce={false}` drops the alert", () => {
    const first = renderKapi(<Lines error="El debe y el haber no coinciden" />);
    expect(screen.getByText("El debe y el haber no coinciden")).toHaveAttribute("role", "alert");
    expect(screen.getByRole("group", { name: "Imputaciones" })).toHaveAttribute("aria-invalid", "true");
    first.unmount();
    renderKapi(<Lines error="El debe y el haber no coinciden" errorAnnounce={false} />);
    expect(screen.getByText("El debe y el haber no coinciden")).not.toHaveAttribute("role");
    expect(screen.getByRole("group", { name: "Imputaciones" })).toHaveAccessibleDescription(
      "El debe y el haber no coinciden"
    );
  });

  it("texts come from `labels` and `addLabel`, and parts take `classNames`", () => {
    const { container } = renderKapi(
      <Lines
        addLabel="Agregar imputación"
        labels={{ removeRow: (n) => `Borrar imputación ${n}`, row: (n) => `Imputación ${n}`, total: "Suma" }}
        classNames={{ row: "mi-fila" }}
      />
    );
    expect(screen.getByRole("button", { name: "Agregar imputación" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Borrar imputación 2" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Imputación 2" })).toHaveClass("kapi-repeater__row", "mi-fila");
    expect(container.querySelector('[data-slot="repeater-total"]')).toHaveTextContent("Suma175");
  });

  it("exposes the grid template of the columns and the column of a total", () => {
    const { container } = renderKapi(<Lines />);
    const root = container.querySelector<HTMLElement>('[data-slot="repeater"]')!;
    expect(root).toHaveClass("kapi-repeater", "kapi-repeater--columns");
    expect(root.style.getPropertyValue("--kapi-repeater-cols")).toBe("minmax(0, 2fr) minmax(0, 1fr) 140px");
    const total = container.querySelector<HTMLElement>('[data-slot="repeater-total"]')!;
    expect(total.style.getPropertyValue("--kapi-repeater-col")).toBe("3");
  });
});
