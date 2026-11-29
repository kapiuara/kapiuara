import { screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";
import type { KapiTableColumn } from "./tableTypes";

type Row = { id: number; name: string };
const rows: Row[] = [
  { id: 1, name: "Ana" },
  { id: 2, name: "Bruno" },
  { id: 3, name: "Carla" }
];

/* Contador de renders de fila: la columna estable se dibuja una vez por render de cada fila. */
const renders = new Map<number, number>();
const countingColumn: KapiTableColumn<Row> = {
  key: "name",
  label: "Nombre",
  render: (r) => {
    renders.set(r.id, (renders.get(r.id) ?? 0) + 1);
    return r.name;
  }
};
const total = () => [...renders.values()].reduce((a, b) => a + b, 0);

function Host({ onRowClick }: { onRowClick?: (row: Row) => void }) {
  const [tick, setTick] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  return (
    <>
      <button type="button" onClick={() => setTick((t) => t + 1)}>
        Render {tick}
      </button>
      {/* Todo inline, como lo escribe una app: array de columnas, callbacks, labels y anchos. */}
      <KapiTable
        columns={[countingColumn]}
        rows={rows}
        selectable
        selectedIds={selected}
        onSelectedIdsChange={(ids) => setSelected(ids as number[])}
        onRowClick={(r) => onRowClick?.(r)}
        rowMenu={(r) => [{ label: `Borrar ${r.name}`, onClick: () => undefined }]}
        onCopy={() => undefined}
        labels={{ empty: "Nada" }}
        columnWidths={{ name: 200 }}
      />
    </>
  );
}

/**
 * Igual que `Host` pero con `classNames` INLINE, que es como lo escribe una app.
 *
 * Va aparte y no como prop de `Host` porque lo que se mide es justamente que el objeto literal se
 * recree en cada render: ponerlo detrás de una prop opcional invitaría a izarlo a una constante y
 * el test dejaría de medir lo que dice medir.
 */
function HostConClassNames() {
  const [tick, setTick] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setTick((t) => t + 1)}>
        Render {tick}
      </button>
      <KapiTable
        columns={[countingColumn]}
        rows={rows}
        onCopy={() => undefined}
        classNames={{ cell: "x-cell", cellValue: "x-value", cellCopy: "x-copy" }}
      />
    </>
  );
}

describe("KapiTable memo de filas con props inline", () => {
  it("re-renderizar el padre con callbacks inline nuevos no re-renderiza filas", async () => {
    renders.clear();
    const { user } = renderKapi(<Host />);
    const before = total();
    expect(before).toBeGreaterThanOrEqual(rows.length);
    await user.click(screen.getByRole("button", { name: /Render/ }));
    await user.click(screen.getByRole("button", { name: /Render/ }));
    expect(total() - before).toBe(0);
  });

  it("`classNames` inline tampoco re-renderiza filas", async () => {
    /* Las partes que recibe cada fila se derivan de `classNames`, así que si se memoizaran contra
       el OBJETO en vez de contra sus valores, una app que escribe `classNames={{…}}` inline —la
       forma normal— recrearía esas partes en cada render y volvería a dibujar TODAS las filas.
       Es la regresión que este archivo existe para impedir, y los otros tests no la ven: ninguno
       pasa `classNames`, así que con la prop en `undefined` la dependencia queda estable sola.
       (Comprobado mutando: con las deps apuntando al objeto, los seis tests seguían verdes.) */
    renders.clear();
    const { user } = renderKapi(<HostConClassNames />);
    const before = total();
    expect(before).toBeGreaterThanOrEqual(rows.length);
    await user.click(screen.getByRole("button", { name: /Render/ }));
    await user.click(screen.getByRole("button", { name: /Render/ }));
    expect(total() - before).toBe(0);
  });

  it("tildar una fila re-renderiza solo esa fila", async () => {
    renders.clear();
    const { user } = renderKapi(<Host />);
    const before = new Map(renders);
    const row = screen.getByRole("cell", { name: "Bruno" }).closest("tr")!;
    await user.click(within(row).getByRole("checkbox"));
    expect(within(row).getByRole("checkbox")).toBeChecked();
    expect((renders.get(2) ?? 0) - (before.get(2) ?? 0)).toBeGreaterThan(0);
    expect((renders.get(1) ?? 0) - (before.get(1) ?? 0)).toBe(0);
    expect((renders.get(3) ?? 0) - (before.get(3) ?? 0)).toBe(0);
  });

  it("onRowClick inline: el clic llama a la versión del último render", async () => {
    const calls: string[] = [];
    function Clicker() {
      const [n, setN] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setN((x) => x + 1)}>
            Subir
          </button>
          <KapiTable
            columns={[countingColumn]}
            rows={rows}
            onRowClick={(r) => calls.push(`${r.name}:${n}`)}
          />
        </>
      );
    }
    const { user } = renderKapi(<Clicker />);
    await user.click(screen.getByRole("button", { name: "Subir" }));
    await user.click(screen.getByRole("cell", { name: "Ana" }));
    expect(calls).toEqual(["Ana:1"]);
  });

  it("rowMenu inline: el menú ⋯ usa la versión del último render", async () => {
    function MenuHost() {
      const [n, setN] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setN((x) => x + 1)}>
            Subir
          </button>
          <KapiTable
            columns={[countingColumn]}
            rows={rows}
            rowMenu={(r) => [{ label: `Acción ${r.name} ${n}`, onClick: () => undefined }]}
          />
        </>
      );
    }
    const { user } = renderKapi(<MenuHost />);
    await user.click(screen.getByRole("button", { name: "Subir" }));
    const row = screen.getByRole("cell", { name: "Ana" }).closest("tr")!;
    await user.click(within(row).getByRole("button", { name: /más acciones/i }));
    expect(await screen.findByRole("menuitem", { name: "Acción Ana 1" })).toBeInTheDocument();
  });

  it("una columna con `render` nuevo se ve (las columnas se comparan por objeto)", () => {
    const { rerender } = renderKapi(
      <KapiTable
        columns={[{ key: "name", label: "Nombre", render: (r: Row) => `v1 ${r.name}` }]}
        rows={rows}
      />
    );
    expect(screen.getByRole("cell", { name: "v1 Ana" })).toBeInTheDocument();
    rerender(
      <KapiTable
        columns={[{ key: "name", label: "Nombre", render: (r: Row) => `v2 ${r.name}` }]}
        rows={rows}
      />
    );
    expect(screen.getByRole("cell", { name: "v2 Ana" })).toBeInTheDocument();
  });

  it("onCopy inline sigue llamándose al copiar", async () => {
    const onCopy = vi.fn();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true
    });
    const { user } = renderKapi(
      <KapiTable
        columns={[{ key: "name", label: "Nombre", copyable: true }]}
        rows={rows}
        onCopy={(v) => onCopy(v)}
      />
    );
    const row = screen.getByRole("cell", { name: /Ana/ }).closest("tr")!;
    await user.click(within(row).getByRole("button"));
    expect(onCopy).toHaveBeenCalledWith("Ana");
  });
});
