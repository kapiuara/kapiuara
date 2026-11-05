import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { useKapiTour } from "./feedback/KapiTour";
import { KapiField, useKapiField } from "./inputs/KapiField";
import { KapiInputGroup, useKapiInputGroup } from "./inputs/KapiInputGroup";
import { KapiLocaleProvider, useKapiDir, useKapiWeekStart } from "./locale/KapiLocaleProvider";
import { KapiPanelMiniContext, useKapiPanelMini } from "./navigation/panelMini";

/* Hooks públicos de contexto que ningún test llamaba: qué devuelven fuera y dentro de su proveedor. */

describe("useKapiField", () => {
  it("fuera de un campo es `null`", () => {
    expect(renderHook(() => useKapiField()).result.current).toBeNull();
  });

  it("dentro de un `KapiField` trae ids y estado del campo", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <KapiField label="Correo" htmlFor="correo" help="Institucional" required status="pending">
        {children}
      </KapiField>
    );
    const ctx = renderHook(() => useKapiField(), { wrapper }).result.current;
    expect(ctx).toMatchObject({ controlId: "correo", required: true, invalid: false, busy: true });
    expect(ctx?.labelId).toBeTruthy();
    expect(ctx?.helpId).toBeTruthy();
  });

  it("con `invalid` el campo queda inválido", () => {
    const wrapper = ({ children }: { children: ReactNode }) => <KapiField invalid>{children}</KapiField>;
    const ctx = renderHook(() => useKapiField(), { wrapper }).result.current;
    expect(ctx?.invalid).toBe(true);
    expect(ctx?.labelId).toBeUndefined();
  });
});

describe("useKapiInputGroup", () => {
  it("fuera de un grupo es `null` y dentro trae el tamaño", () => {
    expect(renderHook(() => useKapiInputGroup()).result.current).toBeNull();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <KapiInputGroup size="lg">{children}</KapiInputGroup>
    );
    expect(renderHook(() => useKapiInputGroup(), { wrapper }).result.current).toEqual({ size: "lg" });
  });
});

describe("useKapiDir y useKapiWeekStart", () => {
  it("sin provider: sin dirección y la semana arranca el lunes", () => {
    expect(renderHook(() => useKapiDir()).result.current).toBeUndefined();
    expect(renderHook(() => useKapiWeekStart()).result.current).toBe(1);
  });

  it("toman `dir` y `weekStartsOn` del provider; la prop del componente gana", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <KapiLocaleProvider dir="rtl" weekStartsOn={0}>
        {children}
      </KapiLocaleProvider>
    );
    expect(renderHook(() => useKapiDir(), { wrapper }).result.current).toBe("rtl");
    expect(renderHook(() => useKapiWeekStart(), { wrapper }).result.current).toBe(0);
    expect(renderHook(() => useKapiWeekStart(3), { wrapper }).result.current).toBe(3);
  });

  it("un valor fuera de 0..6 se ignora y cae al del provider", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <KapiLocaleProvider weekStartsOn={6}>{children}</KapiLocaleProvider>
    );
    // @ts-expect-error -- valor inválido a propósito
    expect(renderHook(() => useKapiWeekStart(9), { wrapper }).result.current).toBe(6);
  });
});

describe("useKapiPanelMini", () => {
  it("fuera de un panel no está en mini; dentro devuelve el estado del panel", () => {
    expect(renderHook(() => useKapiPanelMini()).result.current).toMatchObject({
      mini: false,
      tooltipSide: "end"
    });
    const expand = () => {};
    const wrapper = ({ children }: { children: ReactNode }) => (
      <KapiPanelMiniContext.Provider value={{ mini: true, expand, tooltipSide: "start" }}>
        {children}
      </KapiPanelMiniContext.Provider>
    );
    const state = renderHook(() => useKapiPanelMini(), { wrapper }).result.current;
    expect(state).toEqual({ mini: true, expand, tooltipSide: "start" });
  });
});

describe("useKapiTour", () => {
  it("arranca cerrado (o como se pida) y `start`/`close` son estables", () => {
    const { result, rerender } = renderHook(() => useKapiTour());
    const { start, close } = result.current;
    expect(result.current.open).toBe(false);
    act(() => start());
    expect(result.current.open).toBe(true);
    act(() => close());
    expect(result.current.open).toBe(false);
    rerender();
    expect(result.current.start).toBe(start);
    expect(result.current.close).toBe(close);
    expect(renderHook(() => useKapiTour(true)).result.current.open).toBe(true);
  });
});
