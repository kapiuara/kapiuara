import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "./KapiTable";

type Row = { id: number; name: string };
const rows: Row[] = Array.from({ length: 1000 }, (_, i) => ({ id: i + 1, name: `Persona ${i + 1}` }));
const columns = [{ key: "name" as const, label: "Nombre" }];

const bodyRows = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLTableRowElement>("tbody tr:not([aria-hidden])")].filter(
    (tr) => !tr.classList.contains("kapi-subrow")
  );
const wrapOf = (container: HTMLElement) => container.querySelector<HTMLElement>(".kapi-tablewrap")!;

/** Layout falso: cada fila (`data-vindex`) mide `size(index)` y se apila desde 0 (`offsetTop`/`offsetHeight`). */
const fakeRowLayout = (size: (index: number) => number) => {
  const indexOf = (el: HTMLElement) => {
    const attr = el.getAttribute("data-vindex");
    return attr === null ? null : Number(attr);
  };
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    const index = indexOf(this);
    return index === null ? 0 : size(index);
  });
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
    const index = indexOf(this);
    let top = 0;
    for (let i = 0; i < (index ?? 0); i += 1) top += size(i);
    return top;
  });
};

afterEach(() => vi.restoreAllMocks());

describe("KapiTable virtual", () => {
  it("sin virtual dibuja todas las filas (sin cambios)", () => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows.slice(0, 200)} />);
    expect(bodyRows(container)).toHaveLength(200);
    expect(container.querySelector("[data-vindex]")).toBeNull();
  });

  it("alto fijo (por defecto): misma ventana y alto de 46px que antes", () => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} virtual />);
    // 600px visibles de respaldo / 46 = 14 filas + 6 de margen abajo y 6 arriba (en el tope, todas abajo)
    const drawn = bodyRows(container);
    expect(drawn).toHaveLength(26);
    expect(drawn[0]!.style.height).toBe("46px");
    expect(container.querySelector("table")).toHaveClass("is-virtual");
    expect(container.querySelector("[data-vindex]")).toBeNull();
  });

  it('rowHeight="auto": solo una ventana en el DOM, sin alto fijo, filas marcadas para medir', () => {
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} virtual rowHeight="auto" />);
    const drawn = bodyRows(container);
    expect(drawn.length).toBeLessThan(40);
    expect(drawn[0]!.style.height).toBe("");
    expect(drawn[0]).toHaveAttribute("data-vindex", "0");
    expect(container.querySelector("table")).toHaveClass("is-virtual-auto");
    expect(container.querySelector("table")).not.toHaveClass("is-virtual");
  });

  it('rowHeight="auto": usa los altos medidos (filas de 100px → menos filas en la ventana)', () => {
    fakeRowLayout(() => 100);
    const { container } = renderKapi(<KapiTable columns={columns} rows={rows} virtual rowHeight="auto" />);
    // 600 / 100 = 6 visibles + 12 de margen
    expect(bodyRows(container)).toHaveLength(18);
    const pads = container.querySelectorAll<HTMLElement>("tbody tr[aria-hidden]");
    // la primera ventana (26 filas a 46 estimados) se midió a 100: abajo quedan 8 medidas + 974 estimadas
    expect(pads[pads.length - 1]!.style.height).toBe(`${8 * 100 + 974 * 46}px`);
  });

  it('rowHeight="auto" con altos variables: el scroll ubica la fila correcta', () => {
    fakeRowLayout((i) => (i % 2 === 0 ? 30 : 90));
    const { container } = renderKapi(
      <KapiTable columns={columns} rows={rows} virtual rowHeight="auto" estimatedRowHeight={60} />
    );
    const wrap = wrapOf(container);
    // Todas las filas valen 60 de promedio: 300 * 60 = 18000 cae en la fila 300 (estimadas sin medir).
    act(() => {
      wrap.scrollTop = 18000;
      fireEvent.scroll(wrap);
    });
    expect(screen.getByRole("cell", { name: "Persona 301" })).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "Persona 1" })).toBeNull();
  });

  it('rowHeight="auto" permite filas expandibles (con alto fijo no)', async () => {
    const sub = (r: Row) => <p>Detalle de {r.name}</p>;
    const fixed = renderKapi(<KapiTable columns={columns} rows={rows} virtual renderSubComponent={sub} />);
    expect(fixed.container.querySelector(".kapi-expandcol")).toBeNull();
    fixed.unmount();
    const { user, container } = renderKapi(
      <KapiTable columns={columns} rows={rows} virtual rowHeight="auto" renderSubComponent={sub} />
    );
    await user.click(container.querySelector<HTMLButtonElement>("tbody .kapi-expandcol button")!);
    expect(screen.getByText("Detalle de Persona 1")).toBeInTheDocument();
    expect(container.querySelector(".kapi-subrow")).toHaveAttribute("data-vindex", "0");
  });

  it('rowHeight="auto" mantiene selección con Shift sobre filas de la ventana', async () => {
    const onSelectedIdsChange = vi.fn();
    const { user } = renderKapi(
      <KapiTable
        columns={columns}
        rows={rows}
        virtual
        rowHeight="auto"
        selectable
        onSelectedIdsChange={onSelectedIdsChange}
      />
    );
    await user.click(screen.getByRole("checkbox", { name: /Persona 2\b/ }));
    await user.keyboard("{Shift>}");
    await user.click(screen.getByRole("checkbox", { name: /Persona 5\b/ }));
    await user.keyboard("{/Shift}");
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith([2, 3, 4, 5]);
  });
});
