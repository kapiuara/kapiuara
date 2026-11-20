import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";
import type { KapiTableColumn } from "./KapiTable";

type Line = { id: number; account: string; debit: number; credit: number; kind?: "section" };
const rows: Line[] = [
  { id: 1, account: "Caja", debit: 100, credit: 0 },
  { id: 2, account: "Banco", debit: 50, credit: 20 }
];
const columns: KapiTableColumn<Line>[] = [
  { key: "account", label: "Cuenta" },
  { key: "debit", label: "Debe", align: "end" },
  { key: "credit", label: "Haber", align: "end" }
];

describe("KapiTable · footer", () => {
  it("dibuja un <tfoot> con las celdas, y `colSpan` ocupa varias columnas", () => {
    const { container } = renderKapi(
      <KapiTable
        rows={rows}
        columns={columns}
        footer={[[{ content: "Total", colSpan: 2, header: true }, { content: "20" }]]}
      />
    );
    const foot = container.querySelector("tfoot")!;
    expect(foot).not.toBeNull();
    const label = within(foot).getByText("Total");
    expect(label.tagName).toBe("TH");
    expect(label).toHaveAttribute("scope", "row");
    expect(label).toHaveAttribute("colspan", "2");
    expect(within(foot).getByText("20").tagName).toBe("TD");
    // El pie va después del cuerpo, así `position: sticky; bottom: 0` lo deja al final del scroll.
    expect(container.querySelector("tbody + tfoot")).not.toBeNull();
  });

  it("`column` ancla la celda bajo su columna y rellena lo demás", () => {
    const { container } = renderKapi(
      <KapiTable rows={rows} columns={columns} footer={[[{ content: "150", column: "debit" }]]} />
    );
    const cells = [...container.querySelectorAll("tfoot tr > *")];
    expect(cells.map((c) => c.textContent)).toEqual(["", "150", ""]);
  });

  it("una función recibe lo que se ve y permite calcular el total", () => {
    renderKapi(
      <KapiTable
        rows={rows}
        columns={columns}
        footer={({ rows: visible }) => [
          [
            { content: "Suma", column: "account" },
            { content: String(visible.reduce((a, r) => a + r.debit, 0)) }
          ]
        ]}
      />
    );
    expect(screen.getByText("150")).toBeInTheDocument();
  });

  it("varias filas del pie", () => {
    const { container } = renderKapi(
      <KapiTable rows={rows} columns={columns} footer={[[{ content: "Subtotal" }], [{ content: "Total" }]]} />
    );
    expect(container.querySelectorAll("tfoot tr")).toHaveLength(2);
  });

  it("el pie respeta las columnas de checkboxes y de acciones: las cifras siguen bajo su columna", () => {
    const { container } = renderKapi(
      <KapiTable
        rows={rows}
        columns={columns}
        selectable
        actions={() => <button type="button">Ver</button>}
        footer={[[{ content: "Total", colSpan: 3 }]]}
      />
    );
    const cells = [...container.querySelectorAll("tfoot tr > *")];
    // checkbox + celda de 3 columnas + acciones
    expect(cells).toHaveLength(3);
    expect(cells[0]).toHaveClass("kapi-cbcol");
    expect(cells[1]).toHaveAttribute("colspan", "3");
    expect(cells[2]).toHaveClass("kapi-actcol");
  });

  it("si se oculta una columna, la celda anclada a ella no se dibuja y el pie sigue sumando columnas", () => {
    const { container } = renderKapi(
      <KapiTable
        rows={rows}
        columns={columns}
        columnVisibility={{ credit: false }}
        footer={[
          [
            { content: "150", column: "debit" },
            { content: "70", column: "credit" }
          ]
        ]}
      />
    );
    expect([...container.querySelectorAll("tfoot tr > *")].map((c) => c.textContent)).toEqual(["", "150"]);
  });

  it("no se dibuja mientras carga ni sin `footer`", () => {
    const sin = renderKapi(<KapiTable rows={rows} columns={columns} />);
    expect(sin.container.querySelector("tfoot")).toBeNull();
    sin.unmount();
    const cargando = renderKapi(
      <KapiTable rows={rows} columns={columns} loading footer={[[{ content: "Total" }]]} />
    );
    expect(cargando.container.querySelector("tfoot")).toBeNull();
  });

  it("la celda de una columna fijada conserva su geometría", () => {
    const { container } = renderKapi(
      <KapiTable
        rows={rows}
        columns={[{ key: "account", label: "Cuenta", sticky: true, width: 140 }, columns[1]!]}
        footer={[[{ content: "Total" }]]}
      />
    );
    const first = container.querySelector("tfoot tr > :first-child")!;
    expect(first).toHaveClass("is-sticky");
    expect(first).toHaveStyle({ insetInlineStart: "0px" });
  });

  it("no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(
      <KapiTable
        rows={rows}
        columns={columns}
        footer={[[{ content: "Total", colSpan: 2, header: true }, { content: "20" }]]}
      />
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiTable · colSpan de columna", () => {
  const sectioned: Line[] = [{ id: 0, account: "ACTIVO", debit: 0, credit: 0, kind: "section" }, ...rows];
  const spanning: KapiTableColumn<Line>[] = [
    { ...columns[0]!, colSpan: (r) => (r.kind === "section" ? 3 : 1) },
    columns[1]!,
    columns[2]!
  ];

  it("una fila de sección ocupa todo el ancho y las demás celdas de esa fila no se dibujan", () => {
    const { container } = renderKapi(<KapiTable rows={sectioned} columns={spanning} />);
    const bodyRows = container.querySelectorAll("tbody tr");
    const first = [...bodyRows[0]!.children];
    expect(first).toHaveLength(1);
    expect(first[0]).toHaveAttribute("colspan", "3");
    expect(first[0]).toHaveTextContent("ACTIVO");
    // Las filas comunes conservan sus tres celdas.
    expect(bodyRows[1]!.children).toHaveLength(3);
  });

  it("no cruza una columna fijada: la fijada conserva su celda", () => {
    const { container } = renderKapi(
      <KapiTable
        rows={sectioned}
        columns={[
          { ...spanning[0]!, width: 120 },
          columns[1]!,
          { ...columns[2]!, sticky: "right", width: 90 }
        ]}
      />
    );
    const first = [...container.querySelector("tbody tr")!.children];
    expect(first.map((c) => c.getAttribute("colspan"))).toEqual(["2", null]);
  });

  it("la tabla con colSpan no tiene violaciones de accesibilidad", async () => {
    const { container } = renderKapi(<KapiTable rows={sectioned} columns={spanning} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
