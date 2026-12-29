import { act, fireEvent, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";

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

describe("KapiTable orden (DOM)", () => {
  it("el header ordenable alterna aria-sort none → ascending → descending → none", async () => {
    const { user } = renderKapi(<KapiTable columns={columns} rows={rows} />);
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
    renderKapi(<KapiTable columns={columns} rows={rows} />);
    const th = screen.getByRole("columnheader", { name: "Ciudad" });
    expect(th).not.toHaveAttribute("aria-sort");
    expect(within(th).queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("KapiTable selección (DOM)", () => {
  it("tildar filas reporta los ids y el 'seleccionar todo' queda indeterminado", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable onSelectedIdsChange={onSelectedIdsChange} />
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
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable onSelectedIdsChange={onSelectedIdsChange} />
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
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable onSelectedIdsChange={onSelectedIdsChange} />
    );
    screen.getAllByRole("checkbox", { name: /^Seleccionar (Bruno|Ana|Carla)$/ })[1]!.focus();
    await user.keyboard(" ");
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([2]);
  });

  it("el checkbox de cada fila incluye un identificador de la fila en su nombre accesible", () => {
    renderKapi(<KapiTable columns={columns} rows={rows} selectable />);
    // Default: el texto de la primera columna visible.
    expect(screen.getByRole("checkbox", { name: "Seleccionar Bruno" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Seleccionar Ana" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Seleccionar todo" })).toBeInTheDocument();
  });

  it("rowLabel define el nombre del checkbox de fila", () => {
    renderKapi(
      <KapiTable columns={columns} rows={rows} selectable rowLabel={(r) => `${r.name} de ${r.city}`} />
    );
    expect(screen.getByRole("checkbox", { name: "Seleccionar Ana de Paysandú" })).toBeInTheDocument();
  });

  it("si la primera columna no es texto, cae en 'Seleccionar fila N' (con offset de página)", () => {
    const richColumns = [{ key: "badge", label: "Estado", render: () => <b>ok</b> }, ...columns];
    const { unmount } = renderKapi(<KapiTable columns={richColumns} rows={rows} selectable />);
    expect(screen.getByRole("checkbox", { name: "Seleccionar fila 2" })).toBeInTheDocument();
    unmount();
    renderKapi(
      <KapiTable
        columns={richColumns}
        rows={rows}
        selectable
        pagination={{ page: 2, pageSize: 3, total: 6, onPageChange: () => undefined }}
      />
    );
    expect(screen.getByRole("checkbox", { name: "Seleccionar fila 4" })).toBeInTheDocument();
  });

  it("los textos salen de labels (selectRowNamed / selectRow)", () => {
    renderKapi(
      <KapiTable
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
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} selectable />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiTable selección por condición (DOM)", () => {
  const long = { id: "long", label: "Nombre largo", match: (r: Row) => r.name.length === 5 };
  const none = { id: "none", label: "Sin coincidencias", match: (r: Row) => r.city === "Nunca" };
  const openMenu = async (user: ReturnType<typeof renderKapi>["user"]) =>
    user.click(screen.getByRole("button", { name: "Seleccionar por condición" }));

  it("elegir una condición deja tildadas exactamente las filas que la cumplen", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        selectable
        selectionPresets={[long, none]}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Nombre largo (2)" }));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([1, 3]);
    expect(screen.getByRole("checkbox", { name: "Seleccionar Bruno" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Seleccionar Ana" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Seleccionar Carla" })).toBeChecked();
  });

  it("una condición sin coincidencias aparece deshabilitada y no cambia la selección", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        selectable
        selectionPresets={[long, none]}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await openMenu(user);
    const item = screen.getByRole("menuitem", { name: "Sin coincidencias (0)" });
    expect(item).toHaveAttribute("aria-disabled", "true");
    await user.click(item);
    expect(onSelectedIdsChange).not.toHaveBeenCalled();
  });

  it("una fila que isRowSelectable rechaza no se selecciona aunque cumpla la condición", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        selectable
        isRowSelectable={(r) => r.id !== 1}
        selectionPresets={[long]}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Nombre largo (1)" }));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([3]);
  });

  it("con `getRowKey`, seleccionar todo usa las MISMAS claves que las filas", async () => {
    // El hallazgo que esto cierra: `getRowKey` recibía el índice, y cada llamador tenía a mano el de
    // una lista distinta —la filtrada por `isRowSelectable` acá, la del preset en los presets, la de
    // la página al dibujar—. Con una clave posicional, seleccionar todo elegía ids que las filas
    // dibujadas no tenían. Ahora la clave sale sólo de la FILA, así que no hay índice que desalinear.
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        selectable
        isRowSelectable={(r) => r.id !== 1}
        getRowKey={(r) => `fila-${r.id}`}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await user.click(screen.getByRole("checkbox", { name: "Seleccionar todo" }));
    const elegidos = onSelectedIdsChange.mock.calls.at(-1)?.[0] as string[];
    // Las claves que la tabla dibuja para esas mismas filas, derivadas igual.
    const esperadas = rows.filter((r) => r.id !== 1).map((r) => `fila-${r.id}`);
    expect(elegidos).toEqual(esperadas);
  });

  it("conserva lo seleccionado fuera de las filas que la tabla conoce y reemplaza lo de adentro", async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        selectable
        selectedIds={[2, 99]}
        selectionPresets={[long]}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await openMenu(user);
    await user.click(screen.getByRole("menuitem", { name: "Nombre largo (2)" }));
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([99, 1, 3]);
  });

  it("cada ítem muestra cuántas filas cumple su condición", async () => {
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable selectionPresets={[long, none]} />
    );
    await openMenu(user);
    expect(screen.getByRole("menuitem", { name: "Nombre largo (2)" })).toBeInTheDocument();
  });

  it("el número respeta el filtro: cuenta lo que el clic va a seleccionar", async () => {
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable filterable selectionPresets={[long]} />
    );
    await user.type(screen.getByPlaceholderText("Filtrar…"), "Carla");
    await openMenu(user);
    expect(screen.getByRole("menuitem", { name: "Nombre largo (1)" })).toBeInTheDocument();
  });

  it("una condición sin filas muestra (0) y queda deshabilitada", async () => {
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable selectionPresets={[long, none]} />
    );
    await openMenu(user);
    const item = screen.getByRole("menuitem", { name: "Sin coincidencias (0)" });
    expect(item).toHaveAttribute("aria-disabled", "true");
  });

  it("sin selectionPresets la cabecera no dibuja el menú", () => {
    renderKapi(<KapiTable columns={columns} rows={rows} selectable />);
    expect(screen.queryByRole("button", { name: "Seleccionar por condición" })).not.toBeInTheDocument();
  });

  it("con el menú abierto no tiene violaciones de axe", async () => {
    const { container, user } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable selectionPresets={[long, none]} />
    );
    await openMenu(user);
    expect(await axe(container)).toHaveNoViolations();
  });

  describe("condición remota (`count` + `onSelect`)", () => {
    const remote = (extra: { count?: number; pending?: boolean; onSelect?: () => void } = {}) => ({
      id: "remote",
      label: "En el servidor",
      count: extra.count ?? 1240,
      onSelect: extra.onSelect ?? (() => {}),
      ...(extra.pending !== undefined && { pending: extra.pending })
    });

    it("muestra su `count` y no el de las filas que la tabla conoce", async () => {
      const { user } = renderKapi(
        <KapiTable columns={columns} rows={rows} selectable selectionPresets={[remote()]} />
      );
      await openMenu(user);
      expect(screen.getByRole("menuitem", { name: "En el servidor (1240)" })).toBeInTheDocument();
    });

    it("elegirla llama a `onSelect` y no toca la selección", async () => {
      const onSelect = vi.fn();
      const onSelectedIdsChange = vi.fn();
      const { user } = renderKapi(
        <KapiTable
          columns={columns}
          rows={rows}
          selectable
          selectedIds={[2]}
          selectionPresets={[remote({ onSelect })]}
          onSelectedIdsChange={onSelectedIdsChange}
        />
      );
      await openMenu(user);
      await user.click(screen.getByRole("menuitem", { name: "En el servidor (1240)" }));
      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onSelectedIdsChange).not.toHaveBeenCalled();
      expect(screen.getByRole("checkbox", { name: "Seleccionar Bruno" })).not.toBeChecked();
    });

    it("con `pending` queda deshabilitada, no ejecuta y se ve cargando", async () => {
      const onSelect = vi.fn();
      const { user } = renderKapi(
        <KapiTable
          columns={columns}
          rows={rows}
          selectable
          selectionPresets={[remote({ pending: true, onSelect })]}
        />
      );
      await openMenu(user);
      const item = screen.getByRole("menuitem", { name: /En el servidor/ });
      expect(item).toHaveAttribute("aria-disabled", "true");
      expect(item.querySelector(".kapi-table-spin")).not.toBeNull();
      expect(item).toHaveTextContent("Cargando…");
      await user.click(item);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it("con `pending` va sin contador y al terminar vuelve a mostrarlo", async () => {
      const { user, rerender } = renderKapi(
        <KapiTable columns={columns} rows={rows} selectable selectionPresets={[remote({ pending: true })]} />
      );
      await openMenu(user);
      const item = screen.getByRole("menuitem", { name: /En el servidor/ });
      expect(item).not.toHaveTextContent("1240");
      expect(item).not.toHaveTextContent("(");
      rerender(
        <KapiTable columns={columns} rows={rows} selectable selectionPresets={[remote({ pending: false })]} />
      );
      const done = screen.getByRole("menuitem", { name: "En el servidor (1240)" });
      expect(done).not.toHaveAttribute("aria-disabled", "true");
    });

    it("con `count: 0` queda deshabilitada", async () => {
      const onSelect = vi.fn();
      const { user } = renderKapi(
        <KapiTable
          columns={columns}
          rows={rows}
          selectable
          selectionPresets={[remote({ count: 0, onSelect })]}
        />
      );
      await openMenu(user);
      const item = screen.getByRole("menuitem", { name: "En el servidor (0)" });
      expect(item).toHaveAttribute("aria-disabled", "true");
      await user.click(item);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it("convive con una local sin cambiarle el comportamiento", async () => {
      const onSelectedIdsChange = vi.fn();
      const { user } = renderKapi(
        <KapiTable
          columns={columns}
          rows={rows}
          selectable
          selectionPresets={[long, remote()]}
          onSelectedIdsChange={onSelectedIdsChange}
        />
      );
      await openMenu(user);
      await user.click(screen.getByRole("menuitem", { name: "Nombre largo (2)" }));
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith([1, 3]);
    });

    it("pendiente y con el menú abierto no tiene violaciones de axe", async () => {
      const { container, user } = renderKapi(
        <KapiTable
          columns={columns}
          rows={rows}
          selectable
          selectionPresets={[long, remote({ pending: true })]}
        />
      );
      await openMenu(user);
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});

describe("KapiTable seleccionar todo el dataset (DOM)", () => {
  const selectAll = (user: ReturnType<typeof renderKapi>["user"]) =>
    user.click(screen.getByRole("checkbox", { name: "Seleccionar todo" }));

  it("sin `dataset` no dibuja ninguna franja", async () => {
    const { user } = renderKapi(<KapiTable columns={columns} rows={rows} selectable />);
    await selectAll(user);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  // La región viva existe desde que se monta la tabla (si no, un lector de pantalla no anunciaría el
  // aviso al aparecer: ver el comentario en KapiTable.tsx), así que «no ofrece nada» se afirma sobre su
  // contenido vacío, no sobre la ausencia del nodo.
  it("con selección parcial no ofrece nada: no se extrapola al dataset", async () => {
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable dataset={{ total: 1234, onSelect: vi.fn() }} />
    );
    await user.click(screen.getByRole("checkbox", { name: "Seleccionar Ana" }));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("la región viva ya está montada antes de que haya aviso, para que se anuncie al aparecer", () => {
    renderKapi(
      <KapiTable columns={columns} rows={rows} selectable dataset={{ total: 1234, onSelect: vi.fn() }} />
    );
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("al seleccionar todo lo que la tabla tiene ofrece extender, con los dos números", async () => {
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable dataset={{ total: 14760, onSelect: vi.fn() }} />
    );
    await selectAll(user);
    const notice = screen.getByRole("status");
    expect(notice).toHaveTextContent("Seleccionaste las 3 de esta página.");
    expect(
      within(notice).getByRole("button", { name: "Seleccionar las 14.760 del total" })
    ).toBeInTheDocument();
  });

  it("si no hay más filas afuera no ofrece nada", async () => {
    const { user } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable dataset={{ total: 3, onSelect: vi.fn() }} />
    );
    await selectAll(user);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("aceptar llama a onSelect y NO toca selectedIds", async () => {
    const onSelect = vi.fn();
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        selectable
        dataset={{ total: 50, onSelect }}
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await selectAll(user);
    onSelectedIdsChange.mockClear();
    await user.click(screen.getByRole("button", { name: "Seleccionar las 50 del total" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelectedIdsChange).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox", { name: "Seleccionar todo" })).toBeChecked();
  });

  it("con `selected` muestra el aviso extendido; deshacer sólo existe con onClear", () => {
    const base = { total: 50, selected: true, onSelect: vi.fn() };
    const { unmount } = renderKapi(<KapiTable columns={columns} rows={rows} selectable dataset={base} />);
    expect(screen.getByRole("status")).toHaveTextContent("Están seleccionadas las 50 del total.");
    expect(within(screen.getByRole("status")).queryByRole("button")).not.toBeInTheDocument();
    unmount();
    const onClear = vi.fn();
    renderKapi(<KapiTable columns={columns} rows={rows} selectable dataset={{ ...base, onClear }} />);
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("los textos se pueden reemplazar", async () => {
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        selectable
        dataset={{
          total: 50,
          onSelect: vi.fn(),
          hintLabel: (shown, total) => `${shown} de ${total}`,
          actionLabel: (total) => `Todas (${total})`
        }}
      />
    );
    await selectAll(user);
    expect(screen.getByRole("status")).toHaveTextContent("3 de 50");
    expect(screen.getByRole("button", { name: "Todas (50)" })).toBeInTheDocument();
  });

  it("no tiene violaciones de accesibilidad con la franja visible", async () => {
    const { container, user } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable dataset={{ total: 50, onSelect: vi.fn() }} />
    );
    await selectAll(user);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiTable: loading", () => {
  it("con loadingRows=5 (default) dibuja 5 filas skeleton y oculta los datos", () => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} loading />);
    expect(container.querySelectorAll("tr.kapi-table-skrow")).toHaveLength(5);
    expect(screen.queryByText("Bruno")).not.toBeInTheDocument();
  });

  it("con loadingRows=0 muestra el spinner con el mensaje, sin skeleton", () => {
    const { container } = renderKapi(
      <KapiTable columns={columns} rows={rows} loading loadingRows={0} loadingMessage="Buscando…" />
    );
    expect(container.querySelectorAll("tr.kapi-table-skrow")).toHaveLength(0);
    expect(screen.getByText("Buscando…")).toBeInTheDocument();
    expect(container.querySelector(".kapi-table-spin")).not.toBeNull();
  });
});

describe("KapiTable paginación (DOM)", () => {
  const Paged = ({ onPageChange }: { onPageChange: (p: number) => void }) => {
    const [page, setPage] = useState(1);
    return (
      <KapiTable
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
    const { user, container } = renderKapi(<Paged onPageChange={onPageChange} />);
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

  it("primera y última llevan a los extremos del pie y showEdges={false} las saca", async () => {
    const onPageChange = vi.fn();
    const { user, unmount } = renderKapi(<Paged onPageChange={onPageChange} />);
    const first = screen.getByRole("button", { name: "Primera página" });
    const last = screen.getByRole("button", { name: "Última página" });
    expect(first).toHaveAttribute("aria-disabled", "true");
    await user.click(last);
    expect(onPageChange).toHaveBeenLastCalledWith(2);
    expect(last).toHaveAttribute("aria-disabled", "true");
    await user.click(first);
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    unmount();
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        pagination={{ page: 1, pageSize: 3, total: 6, onPageChange: () => {}, showEdges: false }}
      />
    );
    expect(screen.queryByRole("button", { name: "Primera página" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Última página" })).not.toBeInTheDocument();
  });
});

describe("KapiTable expansión (DOM)", () => {
  it("onExpandedIdsChange recibe los ids expandidos al abrir y cerrar una fila", async () => {
    const onExpandedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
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
    const { user, rerender } = renderKapi(
      <KapiTable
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
      <KapiTable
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

describe("KapiTable toolbar (DOM)", () => {
  it("dibuja el toolbar aunque no haya filtro, CSV ni columnas", async () => {
    const { container } = renderKapi(
      <KapiTable columns={columns} rows={rows} toolbar={<button type="button">Nuevo</button>} />
    );
    const tools = container.querySelector(".kapi-tabletools");
    expect(tools).not.toBeNull();
    expect(within(tools as HTMLElement).getByRole("button", { name: "Nuevo" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("va después del filtro y antes del botón de CSV", () => {
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        filterable
        exportCsv
        toolbar={<button type="button">Nuevo</button>}
      />
    );
    const nuevo = screen.getByRole("button", { name: "Nuevo" });
    const csv = screen.getByRole("button", { name: /Exportar CSV/ });
    const filter = screen.getByRole("searchbox");
    expect(filter.compareDocumentPosition(nuevo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(nuevo.compareDocumentPosition(csv) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("sin toolbar ni herramientas no dibuja la zona", () => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} />);
    expect(container.querySelector(".kapi-tabletools")).toBeNull();
  });

  // `toolbar={cond ? <X/> : null}` y `toolbar={cond && <X/>}` son las dos formas idiomáticas de no
  // pasar contenido: ninguna dibuja nada en React, así que ninguna abre la zona.
  it.each([
    ["null", null],
    ["false", false]
  ])("con toolbar %s no dibuja la zona", (_label, value) => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} toolbar={value} />);
    expect(container.querySelector(".kapi-tabletools")).toBeNull();
  });
});

describe("KapiTable exportar CSV (DOM)", () => {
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
      const { user } = renderKapi(
        <KapiTable columns={columns} rows={rows} exportCsv={{ fileName: "personas" }} />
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
      <KapiTable columns={columns} rows={all.slice(0, 2)} exportCsv={{ rows: all }} />
    );
    expect(text).toBe("\uFEFFNombre,Ciudad\r\nBruno,Salto\r\nAna,Paysandú\r\nCarla,Rivera\r\nDiego,Melo");
  });

  it("exportCsv.rows acepta una función (se llama al exportar)", async () => {
    const getRows = vi.fn(() => rows.slice(2));
    const text = await captureCsv(<KapiTable columns={columns} rows={rows} exportCsv={{ rows: getRows }} />);
    expect(getRows).toHaveBeenCalledTimes(1);
    expect(text).toBe("\uFEFFNombre,Ciudad\r\nCarla,Rivera");
  });
});

/** Renderiza, toca "Exportar CSV" y devuelve el texto del CSV generado. */
async function captureCsv(ui: Parameters<typeof renderKapi>[0]): Promise<string> {
  const create = vi.fn((_blob: Blob) => "blob:fake/csv");
  const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  URL.createObjectURL = create as unknown as typeof URL.createObjectURL;
  URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  try {
    const { user } = renderKapi(ui);
    await user.click(screen.getByRole("button", { name: "Exportar CSV" }));
    return new TextDecoder("utf-8", { ignoreBOM: true }).decode(await create.mock.calls[0]![0].arrayBuffer());
  } finally {
    click.mockRestore();
    URL.createObjectURL = original.create;
    URL.revokeObjectURL = original.revoke;
  }
}

/*
 * Accesibilidad de la tabla que jsdom sí puede verificar. El contraste no va acá a propósito:
 * `src/test/axe.ts` desactiva esa regla porque jsdom no resuelve colores; eso lo cubre
 * `visual/a11y.spec.ts`, que corre en Chromium real.
 */
describe("accesibilidad estructural", () => {
  const resizeHandleOf = (container: HTMLElement, key: string) =>
    container.querySelector<HTMLElement>(`.kapi-colresize[data-col="${key}"]`)!;

  it("el separador publica el ancho declarado de la columna", () => {
    // `aria-valuemin` sin `aria-valuenow` deja un splitter enfocable sin valor (axe: aria-required-attr).
    const withWidth = [{ key: "name" as const, label: "Nombre", width: 240 }, columns[1]!];
    const { container } = renderKapi(<KapiTable columns={withWidth} rows={rows} resizableColumns />);
    const handle = resizeHandleOf(container, "name");
    expect(handle).toHaveAttribute("aria-valuemin", "60");
    expect(handle).toHaveAttribute("aria-valuenow", "240");
  });

  it("sin ancho declarado cae al mínimo, que es relleno y no el ancho real", () => {
    /* jsdom no hace layout, así que `getBoundingClientRect()` devuelve 0 y la medición se descarta:
       es exactamente el estado del primer pintado en un navegador. El valor publicado es el mínimo,
       no un ancho; lo que se pinea acá es que el atributo nunca falte. */
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} resizableColumns />);
    expect(resizeHandleOf(container, "name")).toHaveAttribute("aria-valuenow", "60");
  });

  it("al enfocar el tirador mide el ancho real del th y lo publica", () => {
    /* El camino que recorre el navegador y jsdom no: se simula el layout sobre el `th` y se enfoca
       el tirador, que es cuando un lector va a leer el valor. Sin la medición esto queda en 60. */
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} resizableColumns />);
    const handle = resizeHandleOf(container, "name");
    vi.spyOn(handle.parentElement!, "getBoundingClientRect").mockReturnValue({ width: 312 } as DOMRect);

    fireEvent.focus(handle);

    expect(handle).toHaveAttribute("aria-valuenow", "312");
  });

  it("la cabecera de la columna de expandir tiene texto para lectores de pantalla", () => {
    const { container } = renderKapi(
      <KapiTable columns={columns} rows={rows} renderSubComponent={(r) => <p>{r.city}</p>} />
    );
    const head = container.querySelector("thead th.kapi-expandcol");
    expect(head).not.toBeNull();
    expect(head).toHaveTextContent("Expandir");
    expect(head!.querySelector(".kapi-sr-only")).not.toBeNull();
  });

  it("nombra la región de búsqueda del filtro, y labels.region la pisa", () => {
    // Dos tablas filtrables en la misma página necesitan nombres distintos (axe: landmark-unique).
    const { unmount } = renderKapi(<KapiTable columns={columns} rows={rows} filterable />);
    expect(screen.getByRole("search")).toHaveAccessibleName("Filtro de la tabla");
    unmount();
    renderKapi(
      <KapiTable columns={columns} rows={rows} filterable labels={{ region: "Filtro de alumnos" }} />
    );
    expect(screen.getByRole("search")).toHaveAccessibleName("Filtro de alumnos");
  });

  it("la región con scroll de la tabla es alcanzable por teclado", () => {
    // Siempre recorta (maxHeight por defecto), así que sin tabIndex un teclado no puede recorrerla.
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} />);
    expect(container.querySelector(".kapi-tablewrap")).toHaveAttribute("tabindex", "0");
  });
});

describe("la zona de herramientas sobrevive al vacío y a la carga", () => {
  /* Tipado a propósito: con `rows={sinFilas}` suelto, TypeScript infiere `T = never` y no queda ninguna
     clave posible para `keyField`. El test pasaría igual —vitest no tipa— y `tsc` se pondría rojo. */
  const sinFilas: Row[] = [];
  /*
   * ES UN CONTRATO, no una casualidad del marcado. La toolbar se dibuja afuera del área de filas y
   * el vacío es una fila de estado adentro del cuerpo, así que un filtro puesto ahí sigue a mano
   * justo cuando más se lo necesita: cuando el filtro no devolvió nada y hay que deshacerlo.
   *
   * Se fija con tests porque mover la toolbar adentro del switch de filas no rompería ninguna otra
   * prueba y dejaría una trampa silenciosa: filtrás hasta cero resultados y te quedás sin los
   * controles. Un consumidor cayó en esa trampa envolviendo la tabla en un chasis propio que
   * cambia la tabla entera por su vacío; la librería no tiene que ser la que la ponga.
   */
  it("con CERO filas, lo que el consumidor puso en `toolbar` sigue dibujado", () => {
    renderKapi(
      <KapiTable columns={columns} rows={sinFilas} keyField="id" toolbar={<button>Mi acción</button>} />
    );
    expect(screen.getByRole("button", { name: "Mi acción" })).toBeInTheDocument();
  });

  it("CARGANDO, también", () => {
    renderKapi(
      <KapiTable
        columns={columns}
        rows={sinFilas}
        keyField="id"
        loading
        toolbar={<button>Mi acción</button>}
      />
    );
    expect(screen.getByRole("button", { name: "Mi acción" })).toBeInTheDocument();
  });

  it("y el filtro propio de la tabla, que es el caso que de verdad importa", () => {
    renderKapi(<KapiTable columns={columns} rows={sinFilas} keyField="id" filterable />);
    expect(screen.getByRole("searchbox")).toBeInTheDocument();
  });
});

describe("KapiTable columnas fijas (DOM)", () => {
  type Persona = { id: number; name: string; city: string; legajo: string };
  const personas: Persona[] = [{ id: 1, name: "Ana", city: "Salto", legajo: "8407" }];
  const cols = [
    { key: "name" as const, label: "Nombre", sticky: true },
    { key: "city" as const, label: "Ciudad" },
    { key: "legajo" as const, label: "Legajo" }
  ];
  const headers = () =>
    screen
      .getAllByRole("columnheader")
      .map((th) => th.textContent?.trim())
      .filter((t) => t && t !== "Acciones");

  it("sin las props de fijado no reordena ni cambia el menú Columnas", async () => {
    const { user } = renderKapi(
      <KapiTable columns={[cols[1]!, cols[0]!, cols[2]!]} rows={personas} columnToggle />
    );
    expect(headers()).toEqual(["Ciudad", "Nombre", "Legajo"]);
    await user.click(screen.getByRole("button", { name: "Columnas" }));
    const panel = screen.getByRole("dialog", { name: "Columnas" });
    expect(within(panel).getAllByRole("listbox")).toHaveLength(1);
    expect(within(panel).getByRole("listbox", { name: "Columnas" })).toHaveFocus();
    expect(within(panel).getAllByRole("option")).toHaveLength(3);
  });

  it("columnPinning: fijar desde Columnas la pasa adelante, la clava y avisa las claves", async () => {
    const onPinned = vi.fn();
    const { user } = renderKapi(
      <KapiTable columns={cols} rows={personas} columnPinning onPinnedColumnsChange={onPinned} />
    );
    expect(headers()).toEqual(["Nombre", "Ciudad", "Legajo"]);
    await user.click(screen.getByRole("button", { name: "Columnas" }));
    const pin = screen.getByRole("listbox", { name: "Fijar a la izquierda" });
    expect(within(pin).getByRole("option", { name: "Nombre" })).toHaveAttribute("aria-selected", "true");
    await user.click(within(pin).getByRole("option", { name: "Legajo" }));
    expect(onPinned).toHaveBeenLastCalledWith({ left: ["name", "legajo"], right: [] });
    expect(headers()).toEqual(["Nombre", "Legajo", "Ciudad"]);
    const legajo = screen.getByRole("columnheader", { name: /Legajo/ });
    expect(legajo).toHaveClass("is-sticky", "is-sticky-last");
    expect(screen.getByRole("columnheader", { name: /Ciudad/ })).not.toHaveClass("is-sticky");
  });

  it("con Columnas y fijado, el menú separa Mostrar de Fijar", async () => {
    const { user, container } = renderKapi(
      <KapiTable columns={cols} rows={personas} columnToggle columnPinning />
    );
    await user.click(screen.getByRole("button", { name: "Columnas" }));
    expect(screen.getByRole("listbox", { name: "Mostrar" })).toBeInTheDocument();
    expect(screen.getByRole("listbox", { name: "Fijar a la izquierda" })).toBeInTheDocument();
    expect(screen.getByRole("listbox", { name: "Fijar a la derecha" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("fijar a la derecha desde Columnas: va al final, se clava desde el borde y la primera dibuja la sombra", async () => {
    const onPinned = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={cols}
        rows={personas}
        columnPinning
        rowMenu={() => [{ label: "Ver" }]}
        onPinnedColumnsChange={onPinned}
      />
    );
    await user.click(screen.getByRole("button", { name: "Columnas" }));
    const right = screen.getByRole("listbox", { name: "Fijar a la derecha" });
    await user.click(within(right).getByRole("option", { name: "Ciudad" }));
    expect(onPinned).toHaveBeenLastCalledWith({ left: ["name"], right: ["city"] });
    await user.click(within(right).getByRole("option", { name: "Legajo" }));
    expect(onPinned).toHaveBeenLastCalledWith({ left: ["name"], right: ["city", "legajo"] });
    expect(headers()).toEqual(["Nombre", "Ciudad", "Legajo"]);
    const ciudad = screen.getByRole("columnheader", { name: /Ciudad/ });
    const legajo = screen.getByRole("columnheader", { name: /Legajo/ });
    expect(ciudad).toHaveClass("is-sticky", "is-sticky-right", "is-sticky-first-right");
    expect(legajo).toHaveClass("is-sticky-right");
    expect(legajo).not.toHaveClass("is-sticky-first-right");
    // jsdom no mide: Acciones vale 0 y sin `width` cada fija asume 170.
    // Insets lógicos (en LTR, `right`): en RTL las fijas al fin quedan a la izquierda.
    expect(legajo.style.insetInlineEnd).toBe("0px");
    expect(ciudad.style.insetInlineEnd).toBe("170px");
    // Con fijas pegadas, Acciones deja la sombra a la primera de ellas.
    expect(screen.getByRole("columnheader", { name: "Acciones" })).toHaveClass("is-joined");
    // Tildar a la izquierda una fijada a la derecha la cambia de lado.
    const left = screen.getByRole("listbox", { name: "Fijar a la izquierda" });
    await user.click(within(left).getByRole("option", { name: "Legajo" }));
    expect(onPinned).toHaveBeenLastCalledWith({ left: ["name", "legajo"], right: ["city"] });
    expect(headers()).toEqual(["Nombre", "Legajo", "Ciudad"]);
  });

  it("panel Columnas: Shift + click oculta un tramo, Escape cierra y devuelve el foco", async () => {
    const onVisibility = vi.fn();
    const { user } = renderKapi(
      <KapiTable columns={cols} rows={personas} columnToggle onColumnVisibilityChange={onVisibility} />
    );
    const trigger = screen.getByRole("button", { name: "Columnas" });
    await user.click(trigger);
    const list = screen.getByRole("listbox", { name: "Columnas" });
    await user.click(within(list).getByRole("option", { name: "Nombre" }));
    await user.keyboard("{Shift>}");
    await user.click(within(list).getByRole("option", { name: "Ciudad" }));
    await user.keyboard("{/Shift}");
    expect(onVisibility).toHaveBeenLastCalledWith({ name: false, city: false, legajo: true });
    expect(headers()).toEqual(["Legajo"]);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Columnas" })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("panel Columnas: con más de 6 columnas un buscador común filtra todas las listas", async () => {
    const many = Array.from({ length: 7 }, (_, i) => ({
      key: `c${i}`,
      label: `Campo ${i}`,
      render: () => "x"
    }));
    const rows = [{ id: "1" }];
    const { user } = renderKapi(<KapiTable columns={many} rows={rows} columnToggle columnPinning />);
    await user.click(screen.getByRole("button", { name: "Columnas" }));
    const search = screen.getByRole("searchbox", { name: "Buscar columna" });
    expect(search).toHaveFocus();
    await user.type(search, "campo 3");
    for (const name of ["Mostrar", "Fijar a la izquierda", "Fijar a la derecha"]) {
      expect(
        within(screen.getByRole("listbox", { name }))
          .getAllByRole("option")
          .map((o) => o.textContent)
      ).toEqual(["Campo 3"]);
    }
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("listbox", { name: "Mostrar" })).toHaveFocus();
  });

  it('sticky: "right" sin props de fijado se respeta sin reordenar', () => {
    renderKapi(
      <KapiTable columns={[cols[1]!, { ...cols[2]!, sticky: "right" as const }, cols[0]!]} rows={personas} />
    );
    expect(headers()).toEqual(["Ciudad", "Legajo", "Nombre"]);
    expect(screen.getByRole("columnheader", { name: /Legajo/ })).toHaveClass("is-sticky-right");
    expect(screen.getByRole("columnheader", { name: /Nombre/ })).toHaveClass("is-sticky", "is-sticky-last");
  });

  it("en un modal que se abre con escala, la fija a la derecha deja el ancho entero de Acciones", () => {
    const rect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue(new DOMRect(0, 0, 96, 40));
    const offset = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
    try {
      renderKapi(
        <KapiTable
          columns={cols}
          rows={personas}
          pinnedColumns={{ left: [], right: ["legajo"] }}
          rowMenu={() => [{ label: "Ver" }]}
        />
      );
      expect(screen.getByRole("columnheader", { name: /Legajo/ }).style.insetInlineEnd).toBe("100px");
    } finally {
      rect.mockRestore();
      offset.mockRestore();
    }
  });

  it("pinnedColumns controlado manda sobre sticky", () => {
    renderKapi(<KapiTable columns={cols} rows={personas} pinnedColumns={{ left: ["legajo"], right: [] }} />);
    expect(headers()).toEqual(["Legajo", "Nombre", "Ciudad"]);
    expect(screen.getByRole("columnheader", { name: /Nombre/ })).not.toHaveClass("is-sticky");
  });

  describe("difuminado del borde derecho", () => {
    const proto = HTMLElement.prototype;
    const withOverflow = (fn: () => void) => {
      const sw = vi.spyOn(proto, "scrollWidth", "get").mockReturnValue(1000);
      try {
        fn();
      } finally {
        sw.mockRestore();
      }
    };
    const wrap = (container: HTMLElement) => container.querySelector(".kapi-tablewrap")!;

    it("difumina cuando queda contenido a la derecha", () => {
      withOverflow(() => {
        const { container } = renderKapi(<KapiTable columns={cols} rows={personas} />);
        expect(wrap(container)).toHaveClass("is-corta-derecha");
      });
    });

    it("no difumina sobre una columna fijada a la derecha (aunque no haya Acciones)", () => {
      withOverflow(() => {
        const { container } = renderKapi(
          <KapiTable columns={cols} rows={personas} pinnedColumns={{ left: [], right: ["legajo"] }} />
        );
        expect(wrap(container)).not.toHaveClass("is-corta-derecha");
        expect(wrap(container)).toHaveClass("is-shaded-end");
      });
    });

    it("la sombra de las fijas a la izquierda se prende recién al scrollear", () => {
      withOverflow(() => {
        const { container } = renderKapi(<KapiTable columns={cols} rows={personas} />);
        const el = wrap(container) as HTMLElement;
        expect(el).not.toHaveClass("is-shaded-start");
        Object.defineProperty(el, "scrollLeft", { configurable: true, value: 40 });
        fireEvent.scroll(el);
        expect(el).toHaveClass("is-shaded-start");
      });
    });

    it("no difumina sobre la columna de acciones clavada a la derecha", () => {
      withOverflow(() => {
        const { container } = renderKapi(
          <KapiTable columns={cols} rows={personas} rowMenu={() => [{ label: "Ver" }]} />
        );
        expect(wrap(container)).not.toHaveClass("is-corta-derecha");
      });
    });
  });
});

describe("KapiTable menú del encabezado (DOM)", () => {
  type Persona = { id: number; name: string; city: string };
  const personas: Persona[] = [
    { id: 1, name: "Bruno", city: "Salto" },
    { id: 2, name: "Ana", city: "Paysandú" },
    { id: 3, name: "Carla", city: "Rivera" }
  ];
  const cols = [
    { key: "name" as const, label: "Nombre", sortable: true },
    { key: "city" as const, label: "Ciudad" }
  ];
  const header = (name: RegExp) => screen.getByRole("columnheader", { name });
  const headers = () => screen.getAllByRole("columnheader").map((th) => th.textContent?.trim());

  it("sin headerMenu, el click derecho en el encabezado no abre nada (comportamiento previo)", () => {
    renderKapi(<KapiTable columns={cols} rows={personas} columnPinning columnToggle />);
    fireEvent.contextMenu(header(/Nombre/), { clientX: 20, clientY: 10 });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("ordenar: descendente reordena y avisa; quitar orden vuelve al original", async () => {
    const onSort = vi.fn();
    const { user, container } = renderKapi(
      <KapiTable columns={cols} rows={personas} headerMenu onSortChange={onSort} />
    );
    fireEvent.contextMenu(header(/Nombre/), { clientX: 20, clientY: 10 });
    const menu = screen.getByRole("menu", { name: "Acciones de la columna Nombre" });
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((i) => i.textContent)
    ).toEqual(["Orden ascendente", "Orden descendente"]);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(within(menu).getByRole("menuitem", { name: "Orden descendente" }));
    expect(onSort).toHaveBeenLastCalledWith({ key: "name", direction: "desc" });
    expect(bodyNames()).toEqual(["Carla", "Bruno", "Ana"]);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.contextMenu(header(/Nombre/), { clientX: 20, clientY: 10 });
    await user.click(screen.getByRole("menuitem", { name: "Quitar orden" }));
    expect(onSort).toHaveBeenLastCalledWith(null);
    expect(bodyNames()).toEqual(["Bruno", "Ana", "Carla"]);
  });

  it("fijar y ocultar desde el encabezado, con las mismas callbacks que el menú Columnas", async () => {
    const onPinned = vi.fn();
    const onVisibility = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={cols}
        rows={personas}
        headerMenu
        columnPinning
        columnToggle
        onPinnedColumnsChange={onPinned}
        onColumnVisibilityChange={onVisibility}
      />
    );
    fireEvent.contextMenu(header(/Ciudad/), { clientX: 20, clientY: 10 });
    await user.click(screen.getByRole("menuitem", { name: "Fijar a la izquierda" }));
    expect(onPinned).toHaveBeenLastCalledWith({ left: ["city"], right: [] });
    expect(headers()).toEqual(["Ciudad", "Nombre"]);

    // Un clic la pasa al otro borde.
    fireEvent.contextMenu(header(/Ciudad/), { clientX: 20, clientY: 10 });
    expect(screen.getAllByRole("menuitem").map((i) => i.textContent)).toEqual([
      "Fijar a la derecha",
      "Desfijar",
      "Ocultar columna"
    ]);
    await user.click(screen.getByRole("menuitem", { name: "Fijar a la derecha" }));
    expect(onPinned).toHaveBeenLastCalledWith({ left: [], right: ["city"] });
    expect(headers()).toEqual(["Nombre", "Ciudad"]);

    fireEvent.contextMenu(header(/Ciudad/), { clientX: 20, clientY: 10 });
    expect(screen.getByRole("menuitem", { name: "Desfijar" })).toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "Ocultar columna" }));
    expect(onVisibility).toHaveBeenLastCalledWith({ city: false });
    expect(headers()).toEqual(["Nombre"]);

    // La última columna visible no se puede ocultar: solo queda ordenar y fijar.
    fireEvent.contextMenu(header(/Nombre/), { clientX: 20, clientY: 10 });
    expect(screen.queryByRole("menuitem", { name: "Ocultar columna" })).not.toBeInTheDocument();
  });

  it("tecla de menú sobre el botón de orden (sin coordenadas): abre igual", () => {
    renderKapi(<KapiTable columns={cols} rows={personas} headerMenu />);
    fireEvent.contextMenu(screen.getByRole("button", { name: /Nombre/ }));
    expect(screen.getByRole("menu", { name: "Acciones de la columna Nombre" })).toBeInTheDocument();
  });

  it("una columna sin acciones posibles no abre un menú vacío", () => {
    renderKapi(<KapiTable columns={cols} rows={personas} headerMenu />);
    fireEvent.contextMenu(header(/Ciudad/), { clientX: 20, clientY: 10 });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});

describe("KapiTable barra: recargar, acciones async y contexto (DOM)", () => {
  const deferred = () => {
    let resolve!: () => void;
    const promise = new Promise<void>((res) => {
      resolve = res;
    });
    return { promise, resolve };
  };

  it("onRefresh: botón Recargar con el contexto visible, ocupado mientras corre y sin doble disparo", async () => {
    const d = deferred();
    const onRefresh = vi.fn(() => d.promise);
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        defaultSort={{ key: "name", direction: "asc" }}
        onRefresh={onRefresh}
      />
    );
    const button = screen.getByRole("button", { name: "Recargar" });
    await user.click(button);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    const [ctx, opts] = onRefresh.mock.calls[0]! as unknown as [
      { rows: Row[]; columns: { key: string }[]; sort: unknown },
      { signal: AbortSignal }
    ];
    expect(ctx.rows.map((r) => r.name)).toEqual(["Ana", "Bruno", "Carla"]);
    expect(ctx.columns.map((c) => c.key)).toEqual(["name", "city"]);
    expect(ctx.sort).toEqual({ key: "name", direction: "asc" });
    expect(opts.signal).toBeInstanceOf(AbortSignal);
    expect(button).toHaveAttribute("aria-busy", "true");
    await user.click(button);
    expect(onRefresh).toHaveBeenCalledTimes(1);
    await act(async () => d.resolve());
    expect(button).not.toHaveAttribute("aria-busy");
  });

  it("onRefresh también suma Recargar al menú contextual de la tabla, después de los ítems propios", async () => {
    const onRefresh = vi.fn();
    const { user, container } = renderKapi(
      <KapiTable columns={columns} rows={rows} contextMenu={[{ label: "Ayuda" }]} onRefresh={onRefresh} />
    );
    // El menú de la tabla se abre con doble click derecho (el simple queda para arrastrar el scroll).
    const wrap = container.querySelector(".kapi-tablewrap")!;
    fireEvent.contextMenu(wrap, { clientX: 30, clientY: 30 });
    fireEvent.contextMenu(wrap, { clientX: 30, clientY: 30 });
    const menu = screen.getByRole("menu");
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((i) => i.textContent)
    ).toEqual(["Ayuda", "Recargar"]);
    await user.click(within(menu).getByRole("menuitem", { name: "Recargar" }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("toolbarActions: botón async que recibe columnas visibles, filtro y selección", async () => {
    const onAction = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        selectable
        columnToggle
        filterable
        defaultColumnVisibility={{ city: false }}
        selectedIds={[2]}
        toolbarActions={[{ id: "pdf", label: "Exportar PDF", onAction }]}
      />
    );
    await user.type(screen.getByRole("searchbox", { name: "Filtrar tabla" }), "a");
    await user.click(screen.getByRole("button", { name: "Exportar PDF" }));
    const ctx = onAction.mock.calls[0]![0] as {
      columns: { key: string }[];
      hiddenColumns: string[];
      filter: unknown;
      selectedIds: number[];
      pagination: unknown;
    };
    expect(ctx.columns.map((c) => c.key)).toEqual(["name"]);
    expect(ctx.hiddenColumns).toEqual(["city"]);
    expect(ctx.filter).toEqual({ text: "a", column: null });
    expect(ctx.selectedIds).toEqual([2]);
    expect(ctx.pagination).toBeNull();
  });

  it("toolbarActions con items: desplegable con separador, ítem async y disparador ocupado mientras corre", async () => {
    const d = deferred();
    const pdf = vi.fn(() => d.promise);
    const excel = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        toolbarActions={[
          {
            id: "export",
            label: "Exportar",
            items: [
              { id: "pdf", label: "PDF", onAction: pdf },
              { sep: true },
              { id: "xls", label: "Excel", onAction: excel }
            ]
          }
        ]}
      />
    );
    const trigger = screen.getByRole("button", { name: "Exportar" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    await user.click(trigger);
    const menu = screen.getByRole("menu", { name: "Exportar" });
    expect(within(menu).getByRole("separator")).toBeInTheDocument();
    await user.click(within(menu).getByRole("menuitem", { name: "PDF" }));
    expect(pdf).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-busy", "true");
    await act(async () => d.resolve());
    expect(trigger).not.toHaveAttribute("aria-busy");
  });

  it("toolbar como función recibe el contexto; disabled como función también", () => {
    renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        toolbar={(ctx) => <span>{ctx.rows.length} filas</span>}
        toolbarActions={[
          { id: "x", label: "Borrar", disabled: (ctx) => ctx.selectedIds.length === 0, onAction: vi.fn() }
        ]}
      />
    );
    expect(screen.getByText("3 filas")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Borrar" })).toBeDisabled();
  });

  it("sin las props nuevas la barra no cambia", () => {
    renderKapi(<KapiTable columns={columns} rows={rows} exportCsv />);
    expect(screen.queryByRole("button", { name: "Recargar" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toContain("Exportar CSV");
  });
});

describe("KapiTable panel Columnas: lado y alto (pins T14)", () => {
  const openAt = async (top: number, bottom: number) => {
    const { user } = renderKapi(<KapiTable columns={columns} rows={rows} columnToggle />);
    const button = screen.getByRole("button", { name: "Columnas" });
    button.getBoundingClientRect = () => ({
      top,
      bottom,
      left: 600,
      right: 700,
      width: 100,
      height: bottom - top,
      x: 600,
      y: top,
      toJSON: () => ({})
    });
    await user.click(button);
    return screen.getByRole("dialog", { name: "Columnas" });
  };

  it("con lugar abajo abre hacia abajo con el alto recortado a ese lugar", async () => {
    const panel = await openAt(100, 136);
    expect(panel).toHaveClass("kapi-dropdown__menu--down");
    expect(panel.style.maxHeight).toBe(`${Math.min(window.innerHeight - 136 - 16, 560)}px`);
  });

  it("con el botón al pie abre hacia arriba con el alto del lugar de arriba", async () => {
    const top = window.innerHeight - 60;
    const panel = await openAt(top, top + 36);
    expect(panel).toHaveClass("kapi-dropdown__menu--up");
    expect(panel.style.maxHeight).toBe(`${Math.min(top - 16, 560)}px`);
  });

  it("justo en el borde de 360px cómodos sigue abajo; un píxel menos va arriba", async () => {
    const bottom = window.innerHeight - 376;
    const down = await openAt(bottom - 36, bottom);
    expect(down).toHaveClass("kapi-dropdown__menu--down");
    expect(down.style.maxHeight).toBe("360px");
  });

  it("se portalea a la raíz con position fixed: ningún overflow de la tarjeta o el split lo recorta", async () => {
    const top = window.innerHeight - 60;
    const panel = await openAt(top, top + 36);
    expect(panel.closest(".kapi-tabletools, .kapi-table-shell")).toBeNull();
    expect(panel.closest(".kapi")).not.toBeNull();
    expect(panel.style.position).toBe("fixed");
    expect(panel.style.top).toBe("auto");
    // jsdom no tiene layout: la caja fixed cae a `innerHeight`, así que termina justo sobre el botón.
    expect(panel.style.bottom).toBe("60px");
  });

  it("un píxel menos que 360 cómodos pero menos lugar arriba: sigue abajo", async () => {
    const bottom = window.innerHeight - 375;
    const panel = await openAt(bottom - 36, bottom);
    expect(panel).toHaveClass("kapi-dropdown__menu--down");
    expect(panel.style.maxHeight).toBe("359px");
  });
});

describe("KapiTable shrink", () => {
  it("una columna `shrink` lleva is-shrink en el encabezado y en sus celdas; las demás no", () => {
    renderKapi(
      <KapiTable
        columns={[
          { key: "name" as const, label: "Nombre" },
          { key: "city" as const, label: "Ciudad", shrink: true }
        ]}
        rows={rows}
      />
    );
    expect(screen.getByRole("columnheader", { name: /Ciudad/ })).toHaveClass("is-shrink");
    expect(screen.getByRole("cell", { name: "Salto" })).toHaveClass("is-shrink");
    expect(screen.getByRole("columnheader", { name: /Nombre/ })).not.toHaveClass("is-shrink");
    expect(screen.getByRole("cell", { name: "Bruno" })).not.toHaveClass("is-shrink");
  });
});
