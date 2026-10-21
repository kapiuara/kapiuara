import { act, renderHook, screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderSuave } from "../../test/renderSuave";
import { CapyTable } from "../data/CapyTable";
import { CapyTableFilter } from "../data/CapyTableFilter";
import { CapyPagination } from "../data/CapyPagination";
import { CapyCountdown } from "../feedback/CapyCountdown";
import { CapyTour } from "../feedback/CapyTour";
import { CapyBulkBar } from "../feedback/CapyBulkBar";
import { CapyNumberStepper } from "../inputs/CapyNumberStepper";
import { CapyLocaleProvider, useCapyLocale, useLabels } from "./CapyLocaleProvider";
import type { CapyLabelOverrides } from "./labelRegistry";

const DEFAULTS = { clear: "Limpiar" };

const withProvider =
  (labels: CapyLabelOverrides, locale?: string) =>
  ({ children }: { children: ReactNode }) => (
    <CapyLocaleProvider locale={locale} labels={labels}>
      {children}
    </CapyLocaleProvider>
  );

describe("useLabels", () => {
  it("sin provider devuelve los defaults", () => {
    const { result } = renderHook(() => useLabels("input", DEFAULTS));
    expect(result.current).toEqual({ clear: "Limpiar" });
  });

  it("sin provider la prop pisa por clave y `undefined` no borra el default", () => {
    const { result } = renderHook(() => useLabels("input", DEFAULTS, { clear: undefined }));
    expect(result.current).toEqual({ clear: "Limpiar" });
  });

  it("el provider pisa los defaults de su clave", () => {
    const { result } = renderHook(() => useLabels("input", DEFAULTS), {
      wrapper: withProvider({ input: { clear: "Clear" } })
    });
    expect(result.current.clear).toBe("Clear");
  });

  it("la prop gana sobre el provider; `undefined` en la prop deja el valor del provider", () => {
    const wrapper = withProvider({ input: { clear: "Clear" } });
    expect(
      renderHook(() => useLabels("input", DEFAULTS, { clear: "Wipe" }), { wrapper }).result.current.clear
    ).toBe("Wipe");
    expect(
      renderHook(() => useLabels("input", DEFAULTS, { clear: undefined }), { wrapper }).result.current.clear
    ).toBe("Clear");
  });

  it("`undefined` en el provider no borra el default; otras claves no se tocan", () => {
    const { result } = renderHook(() => useLabels("input", DEFAULTS), {
      wrapper: withProvider({ input: { clear: undefined }, select: { clear: "Clear" } })
    });
    expect(result.current.clear).toBe("Limpiar");
  });

  it("resultado estable entre renders si no cambia nada", () => {
    const prop = { clear: "Wipe" };
    const { result, rerender } = renderHook(() => useLabels("input", DEFAULTS, prop), {
      wrapper: withProvider({ input: { clear: "Clear" } })
    });
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});

describe("useCapyLocale", () => {
  it("undefined sin provider; el del provider más cercano con provider", () => {
    expect(renderHook(() => useCapyLocale()).result.current).toBeUndefined();
    expect(renderHook(() => useCapyLocale(), { wrapper: withProvider({}, "en") }).result.current).toBe("en");
  });
});

describe("CapyLocaleProvider en componentes", () => {
  it("un override del provider aparece en el componente y la prop `labels` le gana", () => {
    renderSuave(
      <CapyLocaleProvider labels={{ numberStepper: { decrease: "Less", increase: "More" } }}>
        <CapyNumberStepper value={1} onChange={() => {}} labels={{ increase: "Plus" }} />
      </CapyLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Less" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Plus" })).toBeInTheDocument();
  });

  it("sin provider no cambia nada", () => {
    renderSuave(<CapyBulkBar count={2} onClear={() => {}} />);
    expect(screen.getByRole("region", { name: "Acciones de selección" })).toBeInTheDocument();
  });

  it("al cambiar los labels del provider el componente se actualiza", () => {
    let setLabels!: (l: CapyLabelOverrides) => void;
    const Host = () => {
      const [labels, set] = useState<CapyLabelOverrides>({ bulkBar: { region: "Bulk" } });
      setLabels = set;
      return (
        <CapyLocaleProvider labels={labels}>
          <CapyBulkBar count={2} onClear={() => {}} />
        </CapyLocaleProvider>
      );
    };
    renderSuave(<Host />);
    expect(screen.getByRole("region", { name: "Bulk" })).toBeInTheDocument();
    act(() => setLabels({ bulkBar: { region: "Selection actions" } }));
    expect(screen.getByRole("region", { name: "Selection actions" })).toBeInTheDocument();
  });
});

// Antes estos cinco hacían `{ ...DEFAULTS, ...labels }`: una clave en `undefined` borraba el default.
describe("ex raw-spread: provider y `undefined` en la prop", () => {
  const rows = [{ name: "Ana", city: "Paraná" }];
  const columns = [
    { key: "name" as const, label: "Nombre" },
    { key: "city" as const, label: "Ciudad" }
  ];

  it("CapyTable", () => {
    const { unmount } = renderSuave(
      <CapyTable columns={columns} rows={rows} selectable labels={{ selectAll: undefined }} />
    );
    expect(screen.getByRole("checkbox", { name: "Seleccionar todo" })).toBeInTheDocument();
    unmount();
    renderSuave(
      <CapyLocaleProvider labels={{ table: { selectAll: "Select all" } }}>
        <CapyTable columns={columns} rows={rows} selectable />
      </CapyLocaleProvider>
    );
    expect(screen.getByRole("checkbox", { name: "Select all" })).toBeInTheDocument();
  });

  it("CapyTableFilter", () => {
    const value = { text: "", column: null };
    const { unmount } = renderSuave(
      <CapyTableFilter columns={columns} value={value} onChange={() => {}} labels={{ filter: undefined }} />
    );
    expect(screen.getByRole("searchbox", { name: "Filtrar tabla" })).toBeInTheDocument();
    unmount();
    renderSuave(
      <CapyLocaleProvider labels={{ tableFilter: { filter: "Filter table" } }}>
        <CapyTableFilter columns={columns} value={value} onChange={() => {}} />
      </CapyLocaleProvider>
    );
    expect(screen.getByRole("searchbox", { name: "Filter table" })).toBeInTheDocument();
  });

  it("CapyPagination", () => {
    const { unmount } = renderSuave(
      <CapyPagination page={1} pageSize={10} total={42} onPageChange={() => {}} labels={{ nav: undefined }} />
    );
    expect(screen.getByRole("navigation", { name: "Paginación" })).toBeInTheDocument();
    unmount();
    renderSuave(
      <CapyLocaleProvider labels={{ pagination: { nav: "Pagination" } }}>
        <CapyPagination page={1} pageSize={10} total={42} onPageChange={() => {}} />
      </CapyLocaleProvider>
    );
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
  });

  it("CapyCountdown", () => {
    const past = Date.now() - 1000;
    const { unmount } = renderSuave(<CapyCountdown to={past} labels={{ overdue: undefined }} />);
    expect(screen.getByRole("timer")).toHaveTextContent("Vencido");
    unmount();
    renderSuave(
      <CapyLocaleProvider labels={{ countdown: { overdue: "Overdue" } }}>
        <CapyCountdown to={past} />
      </CapyLocaleProvider>
    );
    expect(screen.getByRole("timer")).toHaveTextContent("Overdue");
  });

  it("CapyTour", async () => {
    const steps = [{ element: "#paso-a", title: "Primero", description: "Uno" }];
    const Tour = ({ labels }: { labels?: { close?: string | undefined } }) => (
      <>
        <div id="paso-a">A</div>
        <CapyTour steps={steps} open onClose={() => {}} labels={labels} />
      </>
    );
    const { unmount } = renderSuave(<Tour labels={{ close: undefined }} />);
    expect(await screen.findByRole("button", { name: "Cerrar" })).toBeInTheDocument();
    unmount();
    renderSuave(
      <CapyLocaleProvider labels={{ tour: { close: "Close" } }}>
        <Tour />
      </CapyLocaleProvider>
    );
    expect(await screen.findByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});
