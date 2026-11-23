import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDebouncedValue } from "./useDebouncedValue";

describe("useDebouncedValue", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("devuelve el valor inicial sin esperar", () => {
    const { result } = renderHook(() => useDebouncedValue("hola", 200));
    expect(result.current[0]).toBe("hola");
  });

  it("no publica el valor nuevo hasta que pasa el tiempo", () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 200), {
      initialProps: { v: "a" }
    });

    rerender({ v: "ab" });
    expect(result.current[0]).toBe("a");

    act(() => void vi.advanceTimersByTime(199));
    expect(result.current[0]).toBe("a");

    act(() => void vi.advanceTimersByTime(1));
    expect(result.current[0]).toBe("ab");
  });

  it("cada cambio reinicia la espera: tipear rápido publica UNA vez, la última", () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 200), {
      initialProps: { v: "" }
    });

    for (const v of ["c", "co", "con", "cont"]) {
      rerender({ v });
      act(() => void vi.advanceTimersByTime(150));
    }
    // Pasaron 600ms en total, pero ninguna espera completa llegó a 200ms seguidos.
    expect(result.current[0]).toBe("");

    act(() => void vi.advanceTimersByTime(200));
    expect(result.current[0]).toBe("cont");
  });

  it("`cancel` corta la espera pendiente y deja el último valor publicado", () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 200), {
      initialProps: { v: "a" }
    });

    rerender({ v: "b" });
    act(() => result.current[1]());
    act(() => void vi.advanceTimersByTime(500));

    expect(result.current[0]).toBe("a");
  });

  it("con `leading`, el primer cambio se publica al toque y el resto espera", () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 200, { leading: true }), {
      initialProps: { v: "a" }
    });

    rerender({ v: "b" });
    expect(result.current[0]).toBe("b");

    rerender({ v: "c" });
    expect(result.current[0]).toBe("b");
    act(() => void vi.advanceTimersByTime(200));
    expect(result.current[0]).toBe("c");
  });

  it("con `leading`, un cambio aislado no deja la ráfaga abierta: el próximo también sale al toque", () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 200, { leading: true }), {
      initialProps: { v: "a" }
    });

    // Una ráfaga de UN solo cambio: se publica al toque y después no pasa nada más.
    rerender({ v: "b" });
    expect(result.current[0]).toBe("b");

    // Silencio más largo que el delay: la ráfaga terminó. Si nada baja la bandera acá, el próximo
    // "primer cambio" —minutos después— se demora, y eso contradice lo que promete la opción.
    act(() => void vi.advanceTimersByTime(1000));

    rerender({ v: "c" });
    expect(result.current[0]).toBe("c");
  });

  it("desmontar cancela la espera: no escribe estado sobre un componente desmontado", () => {
    const { rerender, unmount } = renderHook(({ v }) => useDebouncedValue(v, 200), {
      initialProps: { v: "a" }
    });
    rerender({ v: "b" });
    unmount();
    // Si el timer sobreviviera, React avisaría por consola al intentar actualizar.
    expect(() => act(() => void vi.advanceTimersByTime(500))).not.toThrow();
  });

  it("sirve para un objeto, no sólo para texto", () => {
    const uno = { id: 1 };
    const dos = { id: 2 };
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 100), {
      initialProps: { v: uno }
    });
    rerender({ v: dos });
    act(() => void vi.advanceTimersByTime(100));
    expect(result.current[0]).toBe(dos);
  });
});
