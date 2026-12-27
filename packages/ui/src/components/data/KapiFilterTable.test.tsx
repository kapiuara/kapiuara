import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiFilterTable } from "./KapiFilterTable";
import type { KapiFilterTableQuery } from "./filterTableLogic";
import type { KapiFilterTableFilter } from "./KapiFilterTable";

type Row = { id: number; name: string; site: string };
const ROWS: Row[] = ["Ana Rossi", "Ana Pérez", "Luis Díaz", "Eva Paz", "Hugo Sosa"].map((name, i) => ({
  id: i + 1,
  name,
  site: i % 2 ? "Sur" : "Norte"
}));
const columns = [
  { key: "name" as const, label: "Nombre" },
  { key: "site" as const, label: "Lugar" }
];
const filters: KapiFilterTableFilter<Row>[] = [{ id: "site", label: "Sede" }];
const box = () => screen.getByRole("searchbox");
const names = () =>
  ROWS.map((r) => r.name).filter((name) => within(screen.getByRole("table")).queryByText(name));
const choose = async (user: ReturnType<typeof renderKapi>["user"], option: string) => {
  await user.click(screen.getByRole("combobox", { name: /Sede/ }));
  await user.click(await screen.findByRole("option", { name: option }));
};

afterEach(() => vi.useRealTimers());

describe("KapiFilterTable · local", () => {
  it("searches and filters its rows, says how many are left, and clears both", async () => {
    const { user } = renderKapi(
      <KapiFilterTable columns={columns} rows={ROWS} filters={filters} aria-label="Personas" />
    );
    expect(names()).toHaveLength(5);
    await user.type(box(), "perez ana");
    expect(names()).toEqual(["Ana Pérez"]);
    expect(screen.getByText("1 resultado")).toHaveAttribute("role", "status");
    await user.clear(box());
    await user.type(box(), "ana");
    await choose(user, "Norte");
    expect(names()).toEqual(["Ana Rossi"]);
    await user.click(screen.getAllByRole("button", { name: /Limpiar filtros/ })[0]!);
    expect(names()).toHaveLength(5);
    expect(box()).toHaveValue("");
  });

  it("has no accessibility violations", async () => {
    const { container } = renderKapi(
      <KapiFilterTable columns={columns} rows={ROWS} filters={filters} aria-label="Personas" />
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("tells nothing matches apart from no data", async () => {
    const { user, rerender } = renderKapi(
      <KapiFilterTable columns={columns} rows={ROWS} emptyMessage="Todavía no hay personas" />
    );
    await user.type(box(), "zzz");
    expect(screen.getByText("Nada coincide con la búsqueda o los filtros")).toBeInTheDocument();
    rerender(<KapiFilterTable key="b" columns={columns} rows={[]} emptyMessage="Todavía no hay personas" />);
    expect(screen.getByText("Todavía no hay personas")).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("goes back to page 1 when a filter changes", async () => {
    const { user } = renderKapi(
      <KapiFilterTable
        columns={columns}
        rows={ROWS}
        filters={filters}
        pagination={{ mode: "client", defaultPageSize: 2, defaultPage: 2 }}
      />
    );
    expect(names()).toEqual(["Luis Díaz", "Eva Paz"]);
    await choose(user, "Norte");
    expect(names()).toEqual(["Ana Rossi", "Luis Díaz"]);
  });

  it("hides a filter that separates nothing, and the bar below `minRows`", () => {
    const one = ROWS.filter((r) => r.site === "Sur");
    const { rerender } = renderKapi(<KapiFilterTable columns={columns} rows={one} filters={filters} />);
    expect(screen.queryByRole("combobox", { name: /Sede/ })).toBeNull();
    rerender(<KapiFilterTable columns={columns} rows={ROWS} filters={filters} minRows={8} />);
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("counts and clears the app's own filters", async () => {
    const onClear = vi.fn();
    const { user } = renderKapi(
      <KapiFilterTable
        columns={columns}
        rows={ROWS}
        extraFilters={{ children: <input aria-label="Año" />, activeCount: 1, onClear }}
        barActions={<button type="button">Agregar</button>}
      />
    );
    expect(screen.getByRole("textbox", { name: "Año" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agregar" })).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: /Limpiar filtros/ })[0]!);
    expect(onClear).toHaveBeenCalledOnce();
  });

  it("the app's own filter: empty means nothing matches, and `resetPageKey` goes back to page 1", () => {
    const pagination = { mode: "client" as const, defaultPageSize: 2, defaultPage: 2 };
    const { rerender } = renderKapi(
      <KapiFilterTable columns={columns} rows={ROWS} pagination={pagination} resetPageKey="2025" />
    );
    expect(names()).toEqual(["Luis Díaz", "Eva Paz"]);
    rerender(<KapiFilterTable columns={columns} rows={ROWS} pagination={pagination} resetPageKey="2026" />);
    expect(names()).toEqual(["Ana Rossi", "Ana Pérez"]);
    rerender(
      <KapiFilterTable
        columns={columns}
        rows={[]}
        emptyMessage="Sin datos"
        extraFilters={{ children: <input aria-label="Año" />, activeCount: 1 }}
      />
    );
    expect(screen.getByText("Nada coincide con la búsqueda o los filtros")).toBeInTheDocument();
  });
});

describe("KapiFilterTable · manual", () => {
  const withOptions = [
    {
      ...filters[0]!,
      options: [
        { value: "s", label: "Sur" },
        { value: "o", label: "Oeste" }
      ]
    }
  ];

  it("does not filter and waits for the last key", () => {
    vi.useFakeTimers();
    const onQueryChange = vi.fn();
    renderKapi(
      <KapiFilterTable
        manual
        columns={columns}
        rows={ROWS}
        filters={withOptions}
        onQueryChange={onQueryChange}
      />
    );
    fireEvent.change(box(), { target: { value: "zz" } });
    fireEvent.change(box(), { target: { value: "zzz" } });
    expect(onQueryChange).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(300));
    expect(onQueryChange).toHaveBeenCalledExactlyOnceWith({ search: "zzz", filters: {} });
    expect(names()).toHaveLength(5);
  });

  it("a query from outside drops what was still waiting", () => {
    vi.useFakeTimers();
    const onQueryChange = vi.fn();
    const props = { manual: true, columns, rows: ROWS, onQueryChange };
    const { rerender } = renderKapi(<KapiFilterTable {...props} query={{ search: "", filters: {} }} />);
    fireEvent.change(box(), { target: { value: "zzz" } });
    rerender(<KapiFilterTable {...props} query={{ search: "ana", filters: {} }} />);
    expect(box()).toHaveValue("ana");
    act(() => void vi.advanceTimersByTime(1000));
    expect(onQueryChange).not.toHaveBeenCalled();
  });

  it("a filter goes at once, with what was being typed", async () => {
    const onQueryChange = vi.fn();
    const { user } = renderKapi(
      <KapiFilterTable
        manual
        searchDelay={60_000}
        columns={columns}
        rows={ROWS}
        filters={withOptions}
        onQueryChange={onQueryChange}
      />
    );
    await user.type(box(), "ana");
    await choose(user, "Oeste");
    expect(onQueryChange).toHaveBeenCalledExactlyOnceWith({ search: "ana", filters: { site: "o" } });
  });

  it("an empty answer with a filter on says nothing matches", () => {
    renderKapi(
      <KapiFilterTable
        manual
        columns={columns}
        rows={[]}
        filters={withOptions}
        query={{ search: "", filters: { site: "s" } }}
        emptyMessage="Sin datos"
      />
    );
    expect(screen.getByText("Nada coincide con la búsqueda o los filtros")).toBeInTheDocument();
  });

  it("follows a query changed from outside, twice to the same text", async () => {
    let set: (q: KapiFilterTableQuery) => void = () => {};
    const Host = () => {
      const [query, setQuery] = useState<KapiFilterTableQuery>({ search: "", filters: {} });
      set = setQuery;
      return <KapiFilterTable columns={columns} rows={ROWS} query={query} onQueryChange={setQuery} />;
    };
    const { user } = renderKapi(<Host />);
    await user.type(box(), "ana");
    act(() => set({ search: "", filters: {} }));
    expect(box()).toHaveValue("");
    act(() => set({ search: "ana", filters: {} }));
    await waitFor(() => expect(box()).toHaveValue("ana"));
    expect(names()).toEqual(["Ana Rossi", "Ana Pérez"]);
  });
});
