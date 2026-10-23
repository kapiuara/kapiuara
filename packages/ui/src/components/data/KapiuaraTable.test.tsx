import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraTable } from "./KapiuaraTable";

type Row = { id: number; name: string; city: string };
const rows: Row[] = [
  { id: 1, name: "Bruno", city: "Salto" },
  { id: 2, name: "Ana", city: "Paysandú" },
  { id: 3, name: "Carla", city: "Rivera" }
];
const columns = [
  { key: "name" as const, label: "Nombre", sortable: true },
  { key: "city" as const, label: "Ciudad" }
];

/** Nombres en el orden en que aparecen las filas del cuerpo. */
const bodyNames = () =>
  within(screen.getAllByRole("rowgroup")[1]!)
    .getAllByRole("row")
    .map(
      (r) =>
        within(r)
          .getAllByRole("cell")
          .find((c) => /Ana|Bruno|Carla/.test(c.textContent ?? ""))?.textContent
    );

describe("KapiuaraTable orden (DOM)", () => {
  it("el header ordenable alterna aria-sort none → ascending → descending → none", async () => {
    const { user } = renderKapiuara(<KapiuaraTable columns={columns} rows={rows} />);
    const th = screen.getByRole("columnheader", { name: /Nombre/ });
    const sortButton = within(th).getByRole("button");
    expect(th).toHaveAttribute("aria-sort", "none");
    expect(bodyNames()).toEqual(["Bruno", "Ana", "Carla"]);

    await user.click(sortButton);
    expect(th).toHaveAttribute("aria-sort", "ascending");
    expect(bodyNames()).toEqual(["Ana", "Bruno", "Carla"]);

    await user.click(sortButton);
    expect(th).toHaveAttribute("aria-sort", "descending");
    expect(bodyNames()).toEqual(["Carla", "Bruno", "Ana"]);

    await user.click(sortButton);
    expect(th).toHaveAttribute("aria-sort", "none");
  });

  it("las columnas no ordenables no llevan aria-sort ni botón", () => {
    renderKapiuara(<KapiuaraTable columns={columns} rows={rows} />);
    const th = screen.getByRole("columnheader", { name: "Ciudad" });
    expect(th).not.toHaveAttribute("aria-sort");
    expect(within(th).queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("KapiuaraTable selección (DOM)", () => {
  it("tildar filas reporta los ids y el 'seleccionar todo' queda indeterminado", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraTable columns={columns} rows={rows} selectable onSelectedIdsChange={onSelectedIdsChange} />
    );
    const rowBoxes = screen.getAllByRole("checkbox", { name: /^Seleccionar (Bruno|Ana|Carla)$/ });
    const all = screen.getByRole("checkbox", { name: "Seleccionar todo" }) as HTMLInputElement;
    expect(rowBoxes).toHaveLength(3);

    await user.click(rowBoxes[0]!);
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([1]);
    expect(rowBoxes[0]).toBeChecked();
    expect(all.indeterminate).toBe(true);
    expect(all).not.toBeChecked();

    await user.click(rowBoxes[0]!);
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([]);
    expect(all.indeterminate).toBe(false);
  });

  it("'seleccionar todo' tilda y destilda todas las filas", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraTable columns={columns} rows={rows} selectable onSelectedIdsChange={onSelectedIdsChange} />
    );
    const all = screen.getByRole("checkbox", { name: "Seleccionar todo" });
    await user.click(all);
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([1, 2, 3]);
    expect(all).toBeChecked();
    screen
      .getAllByRole("checkbox", { name: /^Seleccionar (Bruno|Ana|Carla)$/ })
      .forEach((cb) => expect(cb).toBeChecked());
    await user.click(all);
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([]);
  });

  it("Espacio sobre el checkbox de fila también selecciona", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraTable columns={columns} rows={rows} selectable onSelectedIdsChange={onSelectedIdsChange} />
    );
    screen.getAllByRole("checkbox", { name: /^Seleccionar (Bruno|Ana|Carla)$/ })[1]!.focus();
    await user.keyboard(" ");
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([2]);
  });

  it("el checkbox de cada fila incluye un identificador de la fila en su nombre accesible", () => {
    renderKapiuara(<KapiuaraTable columns={columns} rows={rows} selectable />);
    // Default: el texto de la primera columna visible.
    expect(screen.getByRole("checkbox", { name: "Seleccionar Bruno" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Seleccionar Ana" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Seleccionar todo" })).toBeInTheDocument();
  });

  it("rowLabel define el nombre del checkbox de fila", () => {
    renderKapiuara(
      <KapiuaraTable columns={columns} rows={rows} selectable rowLabel={(r) => `${r.name} de ${r.city}`} />
    );
    expect(screen.getByRole("checkbox", { name: "Seleccionar Ana de Paysandú" })).toBeInTheDocument();
  });

  it("si la primera columna no es texto, cae en 'Seleccionar fila N' (con offset de página)", () => {
    const richColumns = [{ key: "badge", label: "Estado", render: () => <b>ok</b> }, ...columns];
    const { unmount } = renderKapiuara(<KapiuaraTable columns={richColumns} rows={rows} selectable />);
    expect(screen.getByRole("checkbox", { name: "Seleccionar fila 2" })).toBeInTheDocument();
    unmount();
    renderKapiuara(
      <KapiuaraTable
        columns={richColumns}
        rows={rows}
        selectable
        pagination={{ page: 2, pageSize: 3, total: 6, onPageChange: () => undefined }}
      />
    );
    expect(screen.getByRole("checkbox", { name: "Seleccionar fila 4" })).toBeInTheDocument();
  });

  it("los textos salen de labels (selectRowNamed / selectRow)", () => {
    renderKapiuara(
      <KapiuaraTable
        columns={columns}
        rows={rows}
        selectable
        labels={{ selectRowNamed: "Select", selectAll: "Select all" }}
      />
    );
    expect(screen.getByRole("checkbox", { name: "Select Bruno" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select all" })).toBeInTheDocument();
  });

  it("con orden y selección no tiene violaciones de axe", async () => {
    const { container } = renderKapiuara(<KapiuaraTable columns={columns} rows={rows} selectable />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiuaraTable: loading", () => {
  it("con loadingRows=5 (default) dibuja 5 filas skeleton y oculta los datos", () => {
    const { container } = renderKapiuara(<KapiuaraTable columns={columns} rows={rows} loading />);
    expect(container.querySelectorAll("tr.kapiuara-table-skrow")).toHaveLength(5);
    expect(screen.queryByText("Bruno")).not.toBeInTheDocument();
  });

  it("con loadingRows=0 muestra el spinner con el mensaje, sin skeleton", () => {
    const { container } = renderKapiuara(
      <KapiuaraTable columns={columns} rows={rows} loading loadingRows={0} loadingMessage="Buscando…" />
    );
    expect(container.querySelectorAll("tr.kapiuara-table-skrow")).toHaveLength(0);
    expect(screen.getByText("Buscando…")).toBeInTheDocument();
    expect(container.querySelector(".kapiuara-table-spin")).not.toBeNull();
  });
});

describe("KapiuaraTable paginación (DOM)", () => {
  const Paged = ({ onPageChange }: { onPageChange: (p: number) => void }) => {
    const [page, setPage] = useState(1);
    return (
      <KapiuaraTable
        columns={columns}
        rows={rows}
        pagination={{
          page,
          pageSize: 3,
          total: 6,
          onPageChange: (p) => {
            onPageChange(p);
            setPage(p);
          }
        }}
      />
    );
  };

  it("llegar a la última página no pierde el foco; los botones inactivos quedan aria-disabled e ignoran la activación", async () => {
    const onPageChange = vi.fn();
    const { user, container } = renderKapiuara(<Paged onPageChange={onPageChange} />);
    const prev = screen.getByRole("button", { name: "Página anterior" });
    const next = screen.getByRole("button", { name: "Página siguiente" });
    expect(prev).toHaveAttribute("aria-disabled", "true");
    expect(next).not.toHaveAttribute("aria-disabled");
    await user.click(prev);
    expect(onPageChange).not.toHaveBeenCalled();
    next.focus();
    await user.keyboard("{Enter}");
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(next).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(prev).not.toHaveAttribute("aria-disabled");
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiuaraTable expansión (DOM)", () => {
  it("onExpandedIdsChange recibe los ids expandidos al abrir y cerrar una fila", async () => {
    const onExpandedIdsChange = vi.fn();
    const { user } = renderKapiuara(
      <KapiuaraTable
        columns={columns}
        rows={rows}
        renderSubComponent={(r) => `Detalle de ${r.name}`}
        onExpandedIdsChange={onExpandedIdsChange}
      />
    );
    const [first] = screen.getAllByRole("button", { name: "Expandir fila" });
    await user.click(first!);
    expect(onExpandedIdsChange).toHaveBeenLastCalledWith([1]);
    expect(screen.getByText("Detalle de Bruno")).toBeInTheDocument();
    await user.click(first!);
    expect(onExpandedIdsChange).toHaveBeenLastCalledWith([]);
  });

  it("controlado: expandedIds decide qué filas se ven y el callback solo pide el cambio", async () => {
    const onExpandedIdsChange = vi.fn();
    const { user, rerender } = renderKapiuara(
      <KapiuaraTable
        columns={columns}
        rows={rows}
        renderSubComponent={(r) => `Detalle de ${r.name}`}
        expandedIds={[]}
        onExpandedIdsChange={onExpandedIdsChange}
      />
    );
    const [first] = screen.getAllByRole("button", { name: "Expandir fila" });
    await user.click(first!);
    expect(onExpandedIdsChange).toHaveBeenLastCalledWith([1]);
    expect(screen.queryByText("Detalle de Bruno")).not.toBeInTheDocument();
    rerender(
      <KapiuaraTable
        columns={columns}
        rows={rows}
        renderSubComponent={(r) => `Detalle de ${r.name}`}
        expandedIds={[1]}
        onExpandedIdsChange={onExpandedIdsChange}
      />
    );
    expect(screen.getByText("Detalle de Bruno")).toBeInTheDocument();
  });
});

describe("KapiuaraTable exportar CSV (DOM)", () => {
  it("descarga un CSV con BOM, en el orden visible y con el nombre pedido", async () => {
    const create = vi.fn((_blob: Blob) => "blob:fake/csv");
    const revoke = vi.fn();
    const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
    URL.createObjectURL = create as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = revoke;
    // Se guarda el <a> clickeado y se verifica afuera: un expect dentro del handler fallaría en el evento.
    let clicked: { download: string; href: string } | null = null;
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clicked = { download: this.download, href: this.href };
    });
    try {
      const { user } = renderKapiuara(
        <KapiuaraTable columns={columns} rows={rows} exportCsv={{ fileName: "personas" }} />
      );
      await user.click(screen.getByRole("button", { name: "Exportar CSV" }));
      expect(click).toHaveBeenCalledTimes(1);
      expect(clicked).toEqual({ download: "personas.csv", href: "blob:fake/csv" });
      const blob = create.mock.calls[0]![0];
      expect(blob.type).toBe("text/csv;charset=utf-8");
      const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(await blob.arrayBuffer());
      expect(text).toBe("\uFEFFNombre,Ciudad\r\nBruno,Salto\r\nAna,Paysandú\r\nCarla,Rivera");
      // La URL temporal se revoca en el tick siguiente (se espera antes de restaurar el mock).
      await new Promise((r) => setTimeout(r, 0));
      expect(revoke).toHaveBeenCalledWith("blob:fake/csv");
    } finally {
      click.mockRestore();
      URL.createObjectURL = original.create;
      URL.revokeObjectURL = original.revoke;
    }
  });

  it("exportCsv.rows exporta el conjunto completo aunque la tabla muestre solo una página", async () => {
    const all: Row[] = [...rows, { id: 4, name: "Diego", city: "Melo" }];
    const text = await captureCsv(
      <KapiuaraTable columns={columns} rows={all.slice(0, 2)} exportCsv={{ rows: all }} />
    );
    expect(text).toBe("\uFEFFNombre,Ciudad\r\nBruno,Salto\r\nAna,Paysandú\r\nCarla,Rivera\r\nDiego,Melo");
  });

  it("exportCsv.rows acepta una función (se llama al exportar)", async () => {
    const getRows = vi.fn(() => rows.slice(2));
    const text = await captureCsv(
      <KapiuaraTable columns={columns} rows={rows} exportCsv={{ rows: getRows }} />
    );
    expect(getRows).toHaveBeenCalledTimes(1);
    expect(text).toBe("\uFEFFNombre,Ciudad\r\nCarla,Rivera");
  });
});

/** Renderiza, toca "Exportar CSV" y devuelve el texto del CSV generado. */
async function captureCsv(ui: Parameters<typeof renderKapiuara>[0]): Promise<string> {
  const create = vi.fn((_blob: Blob) => "blob:fake/csv");
  const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  URL.createObjectURL = create as unknown as typeof URL.createObjectURL;
  URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  try {
    const { user } = renderKapiuara(ui);
    await user.click(screen.getByRole("button", { name: "Exportar CSV" }));
    return new TextDecoder("utf-8", { ignoreBOM: true }).decode(await create.mock.calls[0]![0].arrayBuffer());
  } finally {
    click.mockRestore();
    URL.createObjectURL = original.create;
    URL.revokeObjectURL = original.revoke;
  }
}
