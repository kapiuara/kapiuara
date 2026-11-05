import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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
