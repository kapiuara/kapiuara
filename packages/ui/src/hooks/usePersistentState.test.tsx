import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { usePersistentState } from "./usePersistentState";

afterEach(() => localStorage.clear());

describe("usePersistentState namespace", () => {
  it("sin namespace la clave queda tal cual (compatibilidad)", () => {
    const { result } = renderHook(() => usePersistentState("tabla:cols", 1));
    act(() => result.current[1](2));
    expect(JSON.parse(localStorage.getItem("tabla:cols")!)).toEqual({ v: 1, data: 2 });
  });

  it("con namespace la clave es `${namespace}:${key}`", () => {
    localStorage.setItem("gestion:cols", JSON.stringify({ v: 1, data: { a: true } }));
    const { result } = renderHook(() =>
      usePersistentState<Record<string, boolean>>("cols", {}, { namespace: "gestion" })
    );
    expect(result.current[0]).toEqual({ a: true });
    act(() => result.current[1]({ b: true }));
    expect(JSON.parse(localStorage.getItem("gestion:cols")!).data).toEqual({ b: true });
    expect(localStorage.getItem("cols")).toBeNull();
  });

  it("dos namespaces con la misma clave no se pisan", () => {
    const a = renderHook(() => usePersistentState("cols", 0, { namespace: "gestion" }));
    const b = renderHook(() => usePersistentState("cols", 0, { namespace: "tramites" }));
    act(() => a.result.current[1](1));
    act(() => b.result.current[1](2));
    expect(JSON.parse(localStorage.getItem("gestion:cols")!).data).toBe(1);
    expect(JSON.parse(localStorage.getItem("tramites:cols")!).data).toBe(2);
  });

  // Comportamiento previo (no cambia acá): clear borra y el efecto vuelve a guardar el inicial.
  it("clear vuelve al valor inicial en la clave namespaced", () => {
    const { result } = renderHook(() => usePersistentState("cols", 0, { namespace: "gestion" }));
    act(() => result.current[1](5));
    act(() => result.current[2].clear());
    expect(result.current[0]).toBe(0);
    expect(JSON.parse(localStorage.getItem("gestion:cols")!).data).toBe(0);
  });

  it("key null sigue siendo memoria pura aunque haya namespace", () => {
    const { result } = renderHook(() => usePersistentState<number>(null, 0, { namespace: "gestion" }));
    act(() => result.current[1](3));
    expect(result.current[0]).toBe(3);
    expect(localStorage.length).toBe(0);
  });
});
