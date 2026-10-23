import { act, renderHook, screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderKapi } from "../../test/renderKapi";
import { KapiTable } from "../data/KapiTable";
import { KapiTableFilter } from "../data/KapiTableFilter";
import { KapiPagination } from "../data/KapiPagination";
import { KapiCountdown } from "../feedback/KapiCountdown";
import { KapiTour } from "../feedback/KapiTour";
import { KapiBulkBar } from "../feedback/KapiBulkBar";
import { KapiNumberStepper } from "../inputs/KapiNumberStepper";
import { KapiLocaleProvider, useKapiLocale, useLabels } from "./KapiLocaleProvider";
import type { KapiLabelOverrides } from "./labelRegistry";

const DEFAULTS = { clear: "Limpiar" };

const withProvider =
  (labels: KapiLabelOverrides, locale?: string) =>
  ({ children }: { children: ReactNode }) => (
    <KapiLocaleProvider locale={locale} labels={labels}>
      {children}
    </KapiLocaleProvider>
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

describe("useKapiLocale", () => {
  it("undefined sin provider; el del provider más cercano con provider", () => {
    expect(renderHook(() => useKapiLocale()).result.current).toBeUndefined();
    expect(renderHook(() => useKapiLocale(), { wrapper: withProvider({}, "en") }).result.current).toBe("en");
  });
});

describe("KapiLocaleProvider en componentes", () => {
  it("un override del provider aparece en el componente y la prop `labels` le gana", () => {
    renderKapi(
      <KapiLocaleProvider labels={{ numberStepper: { decrease: "Less", increase: "More" } }}>
        <KapiNumberStepper value={1} onChange={() => {}} labels={{ increase: "Plus" }} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Less" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Plus" })).toBeInTheDocument();
  });

  it("sin provider no cambia nada", () => {
    renderKapi(<KapiBulkBar count={2} onClear={() => {}} />);
    expect(screen.getByRole("region", { name: "Acciones de selección" })).toBeInTheDocument();
  });

  it("al cambiar los labels del provider el componente se actualiza", () => {
    let setLabels!: (l: KapiLabelOverrides) => void;
    const Host = () => {
      const [labels, set] = useState<KapiLabelOverrides>({ bulkBar: { region: "Bulk" } });
      setLabels = set;
      return (
        <KapiLocaleProvider labels={labels}>
          <KapiBulkBar count={2} onClear={() => {}} />
        </KapiLocaleProvider>
      );
    };
    renderKapi(<Host />);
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

  it("KapiTable", () => {
    const { unmount } = renderKapi(
      <KapiTable columns={columns} rows={rows} selectable labels={{ selectAll: undefined }} />
    );
    expect(screen.getByRole("checkbox", { name: "Seleccionar todo" })).toBeInTheDocument();
    unmount();
    renderKapi(
      <KapiLocaleProvider labels={{ table: { selectAll: "Select all" } }}>
        <KapiTable columns={columns} rows={rows} selectable />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("checkbox", { name: "Select all" })).toBeInTheDocument();
  });

  it("KapiTableFilter", () => {
    const value = { text: "", column: null };
    const { unmount } = renderKapi(
      <KapiTableFilter columns={columns} value={value} onChange={() => {}} labels={{ filter: undefined }} />
    );
    expect(screen.getByRole("searchbox", { name: "Filtrar tabla" })).toBeInTheDocument();
    unmount();
    renderKapi(
      <KapiLocaleProvider labels={{ tableFilter: { filter: "Filter table" } }}>
        <KapiTableFilter columns={columns} value={value} onChange={() => {}} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("searchbox", { name: "Filter table" })).toBeInTheDocument();
  });

  it("KapiPagination", () => {
    const { unmount } = renderKapi(
      <KapiPagination page={1} pageSize={10} total={42} onPageChange={() => {}} labels={{ nav: undefined }} />
    );
    expect(screen.getByRole("navigation", { name: "Paginación" })).toBeInTheDocument();
    unmount();
    renderKapi(
      <KapiLocaleProvider labels={{ pagination: { nav: "Pagination" } }}>
        <KapiPagination page={1} pageSize={10} total={42} onPageChange={() => {}} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
  });

  it("KapiCountdown", () => {
    const past = Date.now() - 1000;
    const { unmount } = renderKapi(<KapiCountdown to={past} labels={{ overdue: undefined }} />);
    expect(screen.getByRole("timer")).toHaveTextContent("Vencido");
    unmount();
    renderKapi(
      <KapiLocaleProvider labels={{ countdown: { overdue: "Overdue" } }}>
        <KapiCountdown to={past} />
      </KapiLocaleProvider>
    );
    expect(screen.getByRole("timer")).toHaveTextContent("Overdue");
  });

  it("KapiTour", async () => {
    const steps = [{ element: "#paso-a", title: "Primero", description: "Uno" }];
    const Tour = ({ labels }: { labels?: { close?: string | undefined } }) => (
      <>
        <div id="paso-a">A</div>
        <KapiTour steps={steps} open onClose={() => {}} labels={labels} />
      </>
    );
    const { unmount } = renderKapi(<Tour labels={{ close: undefined }} />);
    expect(await screen.findByRole("button", { name: "Cerrar" })).toBeInTheDocument();
    unmount();
    renderKapi(
      <KapiLocaleProvider labels={{ tour: { close: "Close" } }}>
        <Tour />
      </KapiLocaleProvider>
    );
    expect(await screen.findByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});
