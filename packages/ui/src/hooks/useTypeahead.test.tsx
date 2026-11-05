import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTypeahead } from "./useTypeahead";

describe("useTypeahead", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("acumula las teclas dentro de la ventana y devuelve el texto armado", () => {
    const { result } = renderHook(() => useTypeahead(500));
    expect(result.current("m")).toBe("m");
    act(() => vi.advanceTimersByTime(400));
    expect(result.current("e")).toBe("me");
  });

  it("pasada la ventana desde la última tecla, vuelve a empezar", () => {
    const { result } = renderHook(() => useTypeahead(500));
    result.current("m");
    act(() => vi.advanceTimersByTime(500));
    expect(result.current("d")).toBe("d");
  });

  it("devuelve la misma función entre renders y no deja timers al desmontar", () => {
    const { result, rerender, unmount } = renderHook(() => useTypeahead(500));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
    first("a");
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
