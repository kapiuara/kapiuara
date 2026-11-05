import { act, renderHook } from "@testing-library/react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { useControllableState } from "./useControllableState";

describe("useControllableState", () => {
  it("sin valor controlado arranca en el default, guarda el cambio y avisa", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useControllableState<string>(undefined, "a", onChange));
    expect(result.current[0]).toBe("a");
    act(() => result.current[1]("b"));
    expect(result.current[0]).toBe("b");
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("acepta un default perezoso", () => {
    const init = vi.fn(() => 3);
    const { result, rerender } = renderHook(() => useControllableState<number>(undefined, init));
    rerender();
    expect(result.current[0]).toBe(3);
    expect(init).toHaveBeenCalledTimes(1);
  });

  it("controlado muestra la prop, no guarda el cambio y solo avisa", () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }: { value: string }) => useControllableState<string>(value, "x", onChange),
      { initialProps: { value: "a" } }
    );
    act(() => result.current[1]("b"));
    expect(result.current[0]).toBe("a");
    expect(onChange).toHaveBeenCalledWith("b");
    rerender({ value: "c" });
    expect(result.current[0]).toBe("c");
  });

  it("null es un valor controlado (p. ej. «sin orden»), no la ausencia de control", () => {
    const { result } = renderHook(() => useControllableState<string | null>(null, "a"));
    act(() => result.current[1]("b"));
    expect(result.current[0]).toBeNull();
  });
});

describe("useControllableState: setter estable y escritura silenciosa", () => {
  it("el setter es el mismo entre renders mientras no cambien el modo ni onChange", () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }: { value: string | undefined }) => useControllableState<string>(value, "a", onChange),
      { initialProps: { value: undefined as string | undefined } }
    );
    const first = result.current[1];
    act(() => result.current[1]("b"));
    expect(result.current[1]).toBe(first);
    rerender({ value: "c" });
    const controlled = result.current[1];
    rerender({ value: "d" });
    expect(result.current[1]).toBe(controlled);
  });

  it("setSilently escribe el interno sin avisar y acepta un updater", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useControllableState<string>(undefined, "hola", onChange));
    act(() => result.current[2]((prev) => `${prev} mundo`));
    expect(result.current[0]).toBe("hola mundo");
    act(() => result.current[2](""));
    expect(result.current[0]).toBe("");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("setSilently no hace nada si está controlado", () => {
    const { result } = renderHook(() => useControllableState<string>("fijo", "x"));
    act(() => result.current[2]("otro"));
    expect(result.current[0]).toBe("fijo");
  });
});

describe("useControllableState: tipo de escritura más angosto", () => {
  it("muestra V pero el setter y onChange reciben S", () => {
    const onChange = vi.fn<(next: number) => void>();
    const { result } = renderHook(() =>
      useControllableState<number | null, number>(undefined, null, onChange)
    );
    expect(result.current[0]).toBeNull();
    act(() => result.current[1](4));
    expect(result.current[0]).toBe(4);
    expect(onChange).toHaveBeenCalledWith(4);
    expectTypeOf(result.current[1]).parameter(0).toEqualTypeOf<number>();
  });
});
