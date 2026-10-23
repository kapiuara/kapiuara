import { act, renderHook, screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderKapiuara } from "../../test/renderKapiuara";
import { KapiuaraTable } from "../data/KapiuaraTable";
import { KapiuaraTableFilter } from "../data/KapiuaraTableFilter";
import { KapiuaraPagination } from "../data/KapiuaraPagination";
import { KapiuaraCountdown } from "../feedback/KapiuaraCountdown";
import { KapiuaraTour } from "../feedback/KapiuaraTour";
import { KapiuaraBulkBar } from "../feedback/KapiuaraBulkBar";
import { KapiuaraNumberStepper } from "../inputs/KapiuaraNumberStepper";
import { KapiuaraLocaleProvider, useKapiuaraLocale, useLabels } from "./KapiuaraLocaleProvider";
import type { KapiuaraLabelOverrides } from "./labelRegistry";

const DEFAULTS = { clear: "Limpiar" };

const withProvider =
  (labels: KapiuaraLabelOverrides, locale?: string) =>
  ({ children }: { children: ReactNode }) => (
    <KapiuaraLocaleProvider locale={locale} labels={labels}>
      {children}
    </KapiuaraLocaleProvider>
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

describe("useKapiuaraLocale", () => {
  it("undefined sin provider; el del provider más cercano con provider", () => {
    expect(renderHook(() => useKapiuaraLocale()).result.current).toBeUndefined();
    expect(renderHook(() => useKapiuaraLocale(), { wrapper: withProvider({}, "en") }).result.current).toBe(
      "en"
    );
  });
});

describe("KapiuaraLocaleProvider en componentes", () => {
  it("un override del provider aparece en el componente y la prop `labels` le gana", () => {
    renderKapiuara(
      <KapiuaraLocaleProvider labels={{ numberStepper: { decrease: "Less", increase: "More" } }}>
        <KapiuaraNumberStepper value={1} onChange={() => {}} labels={{ increase: "Plus" }} />
      </KapiuaraLocaleProvider>
    );
    expect(screen.getByRole("button", { name: "Less" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Plus" })).toBeInTheDocument();
  });

  it("sin provider no cambia nada", () => {
    renderKapiuara(<KapiuaraBulkBar count={2} onClear={() => {}} />);
    expect(screen.getByRole("region", { name: "Acciones de selección" })).toBeInTheDocument();
  });

  it("al cambiar los labels del provider el componente se actualiza", () => {
    let setLabels!: (l: KapiuaraLabelOverrides) => void;
    const Host = () => {
      const [labels, set] = useState<KapiuaraLabelOverrides>({ bulkBar: { region: "Bulk" } });
      setLabels = set;
      return (
        <KapiuaraLocaleProvider labels={labels}>
          <KapiuaraBulkBar count={2} onClear={() => {}} />
        </KapiuaraLocaleProvider>
      );
    };
    renderKapiuara(<Host />);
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

  it("KapiuaraTable", () => {
    const { unmount } = renderKapiuara(
      <KapiuaraTable columns={columns} rows={rows} selectable labels={{ selectAll: undefined }} />
    );
    expect(screen.getByRole("checkbox", { name: "Seleccionar todo" })).toBeInTheDocument();
    unmount();
    renderKapiuara(
      <KapiuaraLocaleProvider labels={{ table: { selectAll: "Select all" } }}>
        <KapiuaraTable columns={columns} rows={rows} selectable />
      </KapiuaraLocaleProvider>
    );
    expect(screen.getByRole("checkbox", { name: "Select all" })).toBeInTheDocument();
  });

  it("KapiuaraTableFilter", () => {
    const value = { text: "", column: null };
    const { unmount } = renderKapiuara(
      <KapiuaraTableFilter
        columns={columns}
        value={value}
        onChange={() => {}}
        labels={{ filter: undefined }}
      />
    );
    expect(screen.getByRole("searchbox", { name: "Filtrar tabla" })).toBeInTheDocument();
    unmount();
    renderKapiuara(
      <KapiuaraLocaleProvider labels={{ tableFilter: { filter: "Filter table" } }}>
        <KapiuaraTableFilter columns={columns} value={value} onChange={() => {}} />
      </KapiuaraLocaleProvider>
    );
    expect(screen.getByRole("searchbox", { name: "Filter table" })).toBeInTheDocument();
  });

  it("KapiuaraPagination", () => {
    const { unmount } = renderKapiuara(
      <KapiuaraPagination
        page={1}
        pageSize={10}
        total={42}
        onPageChange={() => {}}
        labels={{ nav: undefined }}
      />
    );
    expect(screen.getByRole("navigation", { name: "Paginación" })).toBeInTheDocument();
    unmount();
    renderKapiuara(
      <KapiuaraLocaleProvider labels={{ pagination: { nav: "Pagination" } }}>
        <KapiuaraPagination page={1} pageSize={10} total={42} onPageChange={() => {}} />
      </KapiuaraLocaleProvider>
    );
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
  });

  it("KapiuaraCountdown", () => {
    const past = Date.now() - 1000;
    const { unmount } = renderKapiuara(<KapiuaraCountdown to={past} labels={{ overdue: undefined }} />);
    expect(screen.getByRole("timer")).toHaveTextContent("Vencido");
    unmount();
    renderKapiuara(
      <KapiuaraLocaleProvider labels={{ countdown: { overdue: "Overdue" } }}>
        <KapiuaraCountdown to={past} />
      </KapiuaraLocaleProvider>
    );
    expect(screen.getByRole("timer")).toHaveTextContent("Overdue");
  });

  it("KapiuaraTour", async () => {
    const steps = [{ element: "#paso-a", title: "Primero", description: "Uno" }];
    const Tour = ({ labels }: { labels?: { close?: string | undefined } }) => (
      <>
        <div id="paso-a">A</div>
        <KapiuaraTour steps={steps} open onClose={() => {}} labels={labels} />
      </>
    );
    const { unmount } = renderKapiuara(<Tour labels={{ close: undefined }} />);
    expect(await screen.findByRole("button", { name: "Cerrar" })).toBeInTheDocument();
    unmount();
    renderKapiuara(
      <KapiuaraLocaleProvider labels={{ tour: { close: "Close" } }}>
        <Tour />
      </KapiuaraLocaleProvider>
    );
    expect(await screen.findByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});
