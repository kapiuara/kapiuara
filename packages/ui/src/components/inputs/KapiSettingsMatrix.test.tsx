import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { parseRules } from "../../../scripts/cssOrder.mjs";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiLocaleProvider } from "../locale/KapiLocaleProvider";
import { KapiSelect } from "./KapiSelect";
import {
  KapiSettingsMatrix,
  type KapiSettingsMatrixProps,
  type KapiSettingsMatrixValue
} from "./KapiSettingsMatrix";

type Props = KapiSettingsMatrixProps<string, string, string, boolean>;

const COLUMNS = [
  { id: "bell", label: "Campanita" },
  { id: "mail", label: "Correo" },
  { id: "push", label: "Push" }
];
const GROUPS = [
  { id: "orders", label: "Pedidos", description: "Compras y retiros" },
  { id: "tasks", label: "Tareas" }
];
const ROWS: Props["rows"] = [
  { id: "ready", label: "Pedido listo", description: "Cuando se puede retirar", group: "orders" },
  {
    id: "receipt",
    label: "Comprobante",
    group: "orders",
    locked: true,
    lockedReason: "Lo necesitas para retirar el pedido."
  },
  { id: "assigned", label: "Tarea asignada", group: "tasks", unavailable: ["push"] }
];
const VALUE = {
  ready: { bell: true, mail: false },
  receipt: { bell: true, mail: true },
  assigned: { bell: true }
};

const Matrix = (props: Partial<Props>) => (
  <KapiSettingsMatrix rows={ROWS} columns={COLUMNS} groups={GROUPS} defaultValue={VALUE} {...props} />
);
const cell = (name: string) => screen.getByRole("switch", { name });
const box = (name: string) => screen.getByRole<HTMLInputElement>("checkbox", { name });

describe("KapiSettingsMatrix · structure", () => {
  it("is a table with a header per column and per row, and names each switch with both", () => {
    renderKapi(<Matrix aria-label="Avisos" />);
    const table = screen.getByRole("table", { name: "Avisos" });
    expect(within(table).getAllByRole("columnheader")).toHaveLength(3);
    expect(screen.getByRole("rowheader", { name: /^Pedido listo/ })).toBeInTheDocument();
    expect(cell("Pedido listo Campanita")).toBeChecked();
    expect(cell("Pedido listo Correo")).not.toBeChecked();
  });

  it("heads each group and shows the descriptions", () => {
    renderKapi(<Matrix groupTitleAs="h4" />);
    expect(screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual([
      "Pedidos",
      "Tareas"
    ]);
    expect(screen.getByText("Compras y retiros")).toBeInTheDocument();
    expect(screen.getByText("Cuando se puede retirar")).toBeInTheDocument();
  });

  it("without `groups`, the group of the rows is the title", () => {
    renderKapi(<Matrix groups={undefined} rows={[{ id: "ready", label: "Listo", group: "Pedidos" }]} />);
    expect(screen.getByRole("heading", { level: 3, name: "Pedidos" })).toBeInTheDocument();
  });

  it("a cell that does not apply has no control and says so", () => {
    renderKapi(<Matrix />);
    expect(screen.queryByRole("switch", { name: "Tarea asignada Push" })).toBeNull();
    expect(screen.getByRole("row", { name: /^Tarea asignada/ })).toHaveTextContent("No aplica");
  });

  it("takes its texts from the provider and from `labels`", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ settingsMatrix: { table: "Settings", allGroup: "Whole group" } }}>
        <Matrix labels={{ allGroup: "Everything" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("table", { name: "Settings" })).toBeInTheDocument();
    expect(box("Pedidos Everything")).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    const { container } = renderKapi(
      <Matrix
        saving={[{ rowId: "ready", columnId: "mail" }]}
        rows={[...ROWS, { id: "news", label: "Novedades", description: "Una por mes", hasSwitch: true }]}
      />
    );
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiSettingsMatrix · value", () => {
  it("uncontrolled: toggles a cell and tells which one", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Matrix onChange={onChange} />);
    await user.click(cell("Pedido listo Correo"));
    expect(cell("Pedido listo Correo")).toBeChecked();
    expect(onChange).toHaveBeenCalledExactlyOnceWith(
      { ...VALUE, ready: { bell: true, mail: true } },
      { cells: [{ rowId: "ready", columnId: "mail" }] }
    );
  });

  it("controlled: shows the prop until the app changes it", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(<Matrix value={VALUE} onChange={onChange} />);
    await user.click(cell("Pedido listo Campanita"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(cell("Pedido listo Campanita")).toBeChecked();
  });
});

describe("KapiSettingsMatrix · what cannot change", () => {
  it("a locked row shows its value and its reason, tied to each switch", () => {
    renderKapi(<Matrix />);
    const locked = cell("Comprobante Correo");
    expect(locked).toBeChecked();
    expect(locked).toBeDisabled();
    expect(locked).toHaveAccessibleDescription("Lo necesitas para retirar el pedido.");
    expect(screen.getByText("Lo necesitas para retirar el pedido.")).not.toHaveClass("kapi-sr-only");
  });

  it("a locked row without a reason has the default one", () => {
    renderKapi(<Matrix rows={[{ id: "ready", label: "Listo", locked: true }]} />);
    expect(screen.getByText("Obligatorio: no se puede cambiar.")).toBeInTheDocument();
  });

  it("disables a row, a column (with its description) or everything", () => {
    const columns = [COLUMNS[0]!, { ...COLUMNS[2]!, disabled: true, description: "Sin activar" }];
    const rows = [
      { id: "ready", label: "Listo" },
      { id: "late", label: "Demorado", disabled: true }
    ];
    const { rerender } = renderKapi(<Matrix rows={rows} columns={columns} />);
    expect(cell("Listo Campanita")).toBeEnabled();
    expect(cell("Listo Push")).toBeDisabled();
    expect(cell("Listo Push")).toHaveAccessibleDescription("Sin activar");
    expect(cell("Demorado Campanita")).toBeDisabled();
    rerender(<Matrix rows={rows} columns={columns} disabled />);
    expect(cell("Listo Campanita")).toBeDisabled();
    expect(box("Campanita Todas las filas")).toBeDisabled();
  });
});

describe("KapiSettingsMatrix · a whole column or group", () => {
  it("a column: mixed, then all on, then all off, without the locked row", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <Matrix defaultValue={{ ready: { mail: true }, receipt: { mail: true } }} onChange={onChange} />
    );
    const mail = box("Correo Todas las filas");
    expect(mail).toBePartiallyChecked();
    await user.click(mail);
    expect(mail).toBeChecked();
    expect(mail).not.toBePartiallyChecked();
    expect(onChange).toHaveBeenLastCalledWith(expect.anything(), {
      cells: [{ rowId: "assigned", columnId: "mail" }]
    });
    await user.click(mail);
    expect(mail).not.toBeChecked();
    expect(onChange).toHaveBeenLastCalledWith(
      { ready: { mail: false }, receipt: { mail: true }, assigned: { mail: false } },
      {
        cells: [
          { rowId: "ready", columnId: "mail" },
          { rowId: "assigned", columnId: "mail" }
        ]
      }
    );
  });

  it("a group: only its rows, without the cells that are disabled or do not apply", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <Matrix
        columns={[COLUMNS[0]!, { ...COLUMNS[1]!, disabled: true }, COLUMNS[2]!]}
        defaultValue={{}}
        onChange={onChange}
      />
    );
    await user.click(box("Tareas Todo el grupo"));
    expect(onChange).toHaveBeenLastCalledWith(
      { assigned: { bell: true } },
      { cells: [{ rowId: "assigned", columnId: "bell" }] }
    );
    expect(box("Tareas Todo el grupo")).toBeChecked();
    expect(box("Pedidos Todo el grupo")).not.toBeChecked();
  });

  it("there is no box where every row is locked, nor with the toggles off", () => {
    const { rerender } = renderKapi(<Matrix rows={[ROWS[1]!]} />);
    expect(cell("Comprobante Correo")).toBeInTheDocument();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    rerender(<Matrix columnToggles={false} />);
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    rerender(<Matrix groupToggles={false} />);
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  });
});

describe("KapiSettingsMatrix · general switch of a row", () => {
  const rows = [{ id: "news", label: "Novedades", description: "Una por mes", hasSwitch: true }];

  it("its cells are used only while it is on, and keep their values", async () => {
    const onEnabledRowsChange = vi.fn();
    const onChange = vi.fn();
    const { user } = renderKapi(
      <Matrix
        rows={rows}
        defaultValue={{ news: { mail: true } }}
        onEnabledRowsChange={onEnabledRowsChange}
        onChange={onChange}
      />
    );
    const general = cell("Novedades");
    expect(general).not.toBeChecked();
    expect(general).toHaveAccessibleDescription("Una por mes");
    expect(cell("Novedades Correo")).toBeDisabled();
    expect(cell("Novedades Correo")).toHaveAccessibleDescription("Se usa sólo con la fila encendida.");
    await user.click(general);
    expect(onEnabledRowsChange).toHaveBeenLastCalledWith(["news"], { rowId: "news", enabled: true });
    expect(cell("Novedades Correo")).toBeEnabled();
    expect(cell("Novedades Correo")).toBeChecked();
    await user.click(general);
    expect(onEnabledRowsChange).toHaveBeenLastCalledWith([], { rowId: "news", enabled: false });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("controlled, and a column does not touch a row that is off", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <Matrix
        rows={[...rows, { id: "tips", label: "Consejos", hasSwitch: true }]}
        enabledRows={["tips"]}
        defaultValue={{}}
        onChange={onChange}
      />
    );
    await user.click(cell("Novedades"));
    expect(cell("Novedades")).not.toBeChecked();
    await user.click(box("Correo Todas las filas"));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(
      { tips: { mail: true } },
      { cells: [{ rowId: "tips", columnId: "mail" }] }
    );
  });

  it("a locked row cannot be switched off", () => {
    renderKapi(<Matrix rows={[{ ...rows[0]!, locked: true }]} enabledRows={["news"]} />);
    expect(cell("Novedades")).toBeChecked();
    expect(cell("Novedades")).toBeDisabled();
  });
});

describe("KapiSettingsMatrix · saving", () => {
  it("a cell that is saving says so, does not change and keeps the focus", async () => {
    const onChange = vi.fn();
    const Saving = () => {
      const [value, setValue] = useState<KapiSettingsMatrixValue>(VALUE);
      const [saving, setSaving] = useState<Props["saving"]>([]);
      return (
        <Matrix
          value={value}
          saving={saving}
          onChange={(next, change) => {
            onChange();
            setValue(next);
            setSaving(change.cells);
          }}
        />
      );
    };
    const { user } = renderKapi(<Saving />);
    const mail = cell("Pedido listo Correo");
    await user.click(mail);
    expect(mail).toBeChecked();
    expect(mail).toHaveFocus();
    expect(mail).toHaveAccessibleDescription("Guardando");
    expect(mail).toHaveAttribute("aria-disabled", "true");
    await user.click(mail);
    expect(mail).toBeChecked();
    // The boxes that would touch it wait too.
    await user.click(box("Correo Todas las filas"));
    await user.click(box("Pedidos Todo el grupo"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(box("Correo Todas las filas")).toHaveAttribute("aria-disabled", "true");
    expect(box("Tareas Todo el grupo")).not.toHaveAttribute("aria-disabled");
  });
});

describe("KapiSettingsMatrix · mixed box", () => {
  it("stays mixed when a click changes nothing: waiting, or rejected by the app", async () => {
    const { user, rerender } = renderKapi(
      <Matrix value={VALUE} saving={[{ rowId: "ready", columnId: "bell" }]} />
    );
    const orders = box("Pedidos Todo el grupo");
    expect(orders.indeterminate).toBe(true);
    await user.click(orders);
    expect(orders.indeterminate).toBe(true);
    rerender(<Matrix value={VALUE} />);
    await user.click(orders);
    expect(orders.indeterminate).toBe(true);
  });
});

describe("KapiSettingsMatrix · custom cell", () => {
  const PRIORITIES = [
    { value: "low", label: "Baja" },
    { value: "high", label: "Alta" }
  ];

  it("gets its row, its column, its value and the resolved name", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <KapiSettingsMatrix
        rows={[
          { id: "ready", label: <b>Pedido listo</b> },
          { id: "late", label: "Demorado", locked: true }
        ]}
        columns={COLUMNS.slice(0, 2)}
        defaultValue={{ ready: { mail: "low" } }}
        onChange={onChange}
        renderCell={(c) => (
          <KapiSelect
            {...c.controlProps}
            options={PRIORITIES}
            value={c.value ?? null}
            onChange={(next) => next && c.onChange(next)}
          />
        )}
      />
    );
    expect(screen.queryAllByRole("switch")).toHaveLength(0);
    // Nothing to turn on or off: no boxes.
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    await user.click(screen.getByRole("combobox", { name: "Pedido listo, Correo" }));
    await user.click(await screen.findByRole("option", { name: "Alta" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(
      { ready: { mail: "high" } },
      { cells: [{ rowId: "ready", columnId: "mail" }] }
    );
    expect(screen.getByRole("combobox", { name: "Demorado, Correo" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  it("`undefined` keeps the switch, and the column box skips the custom cells", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <Matrix
        defaultValue={{}}
        onChange={onChange}
        renderCell={({ row, column }) =>
          row.id === "ready" && column.id === "bell" ? <button type="button">Elegir</button> : undefined
        }
      />
    );
    expect(screen.getByRole("button", { name: "Elegir" })).toBeInTheDocument();
    await user.click(box("Campanita Todas las filas"));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
      cells: [{ rowId: "assigned", columnId: "bell" }]
    });
  });

  it("its `onChange` does nothing in a locked or saving cell", async () => {
    const onChange = vi.fn();
    const { user } = renderKapi(
      <Matrix
        onChange={onChange}
        saving={[{ rowId: "ready", columnId: "bell" }]}
        renderCell={(c) => (
          <button type="button" onClick={() => c.onChange(false)}>
            {c.controlProps["aria-label"]}
          </button>
        )}
      />
    );
    await user.click(screen.getByRole("button", { name: "Pedido listo, Campanita" }));
    await user.click(screen.getByRole("button", { name: "Comprobante, Campanita" }));
    expect(onChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Tarea asignada, Campanita" }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("says why it is off, like the switch of the other cells", () => {
    renderKapi(
      <KapiSettingsMatrix
        rows={[
          { id: "ready", label: "Pedido listo" },
          { id: "late", label: "Demorado", locked: true, lockedReason: "Lo exige la norma" },
          { id: "news", label: "Novedades", hasSwitch: true }
        ]}
        columns={[{ id: "sms", label: "SMS", description: "Sin saldo", disabled: true }]}
        defaultValue={{}}
        saving={[{ rowId: "ready", columnId: "sms" }]}
        renderCell={(c) => <input {...c.controlProps} />}
      />
    );
    const of = (name: string) => screen.getByRole("textbox", { name });
    expect(of("Pedido listo, SMS")).toHaveAccessibleDescription("Sin saldo Guardando");
    expect(of("Demorado, SMS")).toHaveAccessibleDescription("Lo exige la norma Sin saldo");
    expect(of("Novedades, SMS")).toHaveAccessibleDescription(/ Sin saldo$/);
  });

  it("without a reason, it has no description", () => {
    renderKapi(
      <Matrix renderCell={(c) => (c.row.id === "ready" ? <input {...c.controlProps} /> : undefined)} />
    );
    expect(screen.getByRole("textbox", { name: "Pedido listo, Campanita" })).not.toHaveAttribute(
      "aria-describedby"
    );
  });
});

/* jsdom does not lay out: the rules are checked in the source and the result in a real browser. */
describe("KapiSettingsMatrix · narrow width (CSS)", () => {
  const rules = parseRules(
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), "KapiSettingsMatrix.css"), "utf8")
  );
  const rule = (selector: string, narrow: boolean) =>
    rules.find((r) => r.selector.endsWith(selector) && r.context.includes("@container") === narrow);

  it("stacks by the width of the matrix, with the name of each channel in sight", () => {
    expect(rule(".kapi-setmatrix", false)?.props.get("container")?.value).toContain("inline-size");
    expect(rule(".kapi-setmatrix__cell", true)?.props.get("display")?.value).toBe("block");
    expect(rule(".kapi-setmatrix__celllabel", false)?.props.get("clip-path")?.value).toBe("inset(50%)");
    expect(rule(".kapi-setmatrix__celllabel", true)?.props.get("clip-path")?.value).toBe("none");
  });

  it("each switch takes the height of a control, so it reaches the touch target", () => {
    expect(rule(".kapi-setmatrix__cell > .kapi-switchfield", false)?.props.get("min-height")?.value).toBe(
      "var(--kapi-ctl-h)"
    );
  });
});
