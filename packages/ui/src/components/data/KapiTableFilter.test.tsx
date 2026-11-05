import { act, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiTableFilter, type KapiTableFilterProps } from "./KapiTableFilter";
import type { KapiTableFilterState } from "./tableLogic";

const columns = [
  { key: "name", label: "Nombre" },
  { key: "city", label: "Ciudad" },
  { key: "id", label: "ID", filterable: false }
];

/** Dueño controlado: guarda lo emitido y lo devuelve como `value` (como hace KapiTable). */
const Owner = ({
  onFilter,
  initial = { text: "", column: null },
  ...props
}: Partial<KapiTableFilterProps> & {
  onFilter: (f: KapiTableFilterState) => void;
  initial?: KapiTableFilterState;
}) => {
  const [filter, setFilter] = useState<KapiTableFilterState>(initial);
  return (
    <KapiTableFilter
      columns={columns}
      {...props}
      value={filter}
      onChange={(f) => {
        onFilter(f);
        setFilter(f);
      }}
    />
  );
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const setup = (ui: React.ReactElement) =>
  renderKapi(ui, { user: { advanceTimers: (ms) => vi.advanceTimersByTime(ms) } });

describe("KapiTableFilter (DOM)", () => {
  it("renderiza un grupo con el selector de columna y el campo de búsqueda", () => {
    setup(<Owner onFilter={() => {}} />);
    const search = screen.getByRole("search");
    const group = within(search).getByRole("group");
    expect(within(group).getByRole("combobox", { name: "Columna del filtro" })).toBeInTheDocument();
    expect(within(group).getByRole("searchbox", { name: "Filtrar tabla" })).toBeInTheDocument();
  });

  it("con debounce, tipear emite una sola vez al cumplirse el tiempo", async () => {
    const onFilter = vi.fn();
    const { user } = setup(<Owner onFilter={onFilter} debounce={300} />);
    const input = screen.getByRole("searchbox");
    await user.type(input, "ana");
    expect(input).toHaveValue("ana");
    expect(onFilter).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(300));
    expect(onFilter).toHaveBeenCalledTimes(1);
    expect(onFilter).toHaveBeenLastCalledWith({ text: "ana", column: null });
  });

  it("loadDelay es el nombre canónico y gana sobre debounce", async () => {
    const onFilter = vi.fn();
    const { user } = setup(<Owner onFilter={onFilter} loadDelay={300} debounce={0} />);
    await user.type(screen.getByRole("searchbox"), "ana");
    expect(onFilter).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(300));
    expect(onFilter).toHaveBeenCalledTimes(1);
    expect(onFilter).toHaveBeenLastCalledWith({ text: "ana", column: null });
  });

  it("sin debounce emite en cada tecla", async () => {
    const onFilter = vi.fn();
    const { user } = setup(<Owner onFilter={onFilter} />);
    await user.type(screen.getByRole("searchbox"), "ab");
    expect(onFilter.mock.calls.map(([f]) => f.text)).toEqual(["a", "ab"]);
  });

  it("limpiar vacía el campo y emite texto vacío", async () => {
    const onFilter = vi.fn();
    const { user } = setup(<Owner onFilter={onFilter} initial={{ text: "ana", column: "city" }} />);
    const input = screen.getByRole("searchbox");
    await user.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(onFilter).toHaveBeenLastCalledWith({ text: "", column: "city" });
  });

  it("elegir columna emite al instante (sin esperar el debounce)", async () => {
    const onFilter = vi.fn();
    const { user } = setup(<Owner onFilter={onFilter} debounce={300} />);
    const combo = screen.getByRole("combobox", { name: "Columna del filtro" });
    combo.focus();
    await user.keyboard("{ArrowDown}");
    // Las columnas con filterable: false no se ofrecen.
    expect(screen.queryByRole("option", { name: "ID" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: "Ciudad" }));
    expect(onFilter).toHaveBeenLastCalledWith({ text: "", column: "city" });
  });

  it("la etiqueta visible apunta al campo de texto", () => {
    setup(<Owner onFilter={() => {}} label="Buscar alumno" />);
    const input = screen.getByLabelText("Buscar alumno");
    expect(input).toHaveAttribute("type", "search");
    // Con label visible no se duplica el aria-label por defecto.
    expect(input).not.toHaveAttribute("aria-label");
  });

  it("muestra 'N de M' sólo con filtro activo", () => {
    const { rerender } = setup(
      <KapiTableFilter
        columns={columns}
        value={{ text: "", column: null }}
        onChange={() => {}}
        count={{ shown: 2, total: 5 }}
      />
    );
    const count = () => document.querySelector(".kapi-tablefilter__count");
    expect(count()).toHaveTextContent("");
    rerender(
      <KapiTableFilter
        columns={columns}
        value={{ text: "a", column: null }}
        onChange={() => {}}
        count={{ shown: 2, total: 5 }}
      />
    );
    expect(count()).toHaveTextContent("2 de 5");
  });

  it("no tiene violaciones de axe (con y sin etiqueta visible)", async () => {
    vi.useRealTimers();
    const { container, unmount } = renderKapi(<Owner onFilter={() => {}} />);
    expect(await axe(container)).toHaveNoViolations();
    unmount();
    const labelled = renderKapi(<Owner onFilter={() => {}} label="Buscar" />);
    expect(await axe(labelled.container)).toHaveNoViolations();
  });
});
