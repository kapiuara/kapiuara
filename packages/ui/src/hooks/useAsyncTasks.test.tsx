import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useAsyncTasks } from "./useAsyncTasks";

const deferred = () => {
  let resolve!: () => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("useAsyncTasks", () => {
  it("marca la tarea pendiente mientras corre y la libera al terminar", async () => {
    const d = deferred();
    const { result } = renderHook(() => useAsyncTasks());
    act(() => {
      result.current.run("export", () => d.promise);
    });
    expect(result.current.isPending("export")).toBe(true);
    expect(result.current.isPending("otra")).toBe(false);
    await act(async () => d.resolve());
    expect(result.current.isPending("export")).toBe(false);
  });

  it("no la dispara dos veces mientras sigue pendiente", () => {
    const task = vi.fn(() => new Promise<void>(() => {}));
    const { result } = renderHook(() => useAsyncTasks());
    act(() => {
      result.current.run("r", task);
      result.current.run("r", task);
    });
    expect(task).toHaveBeenCalledTimes(1);
  });

  it("una tarea sincrónica no queda pendiente", () => {
    const task = vi.fn();
    const { result } = renderHook(() => useAsyncTasks());
    act(() => {
      result.current.run("s", task);
    });
    expect(task).toHaveBeenCalledTimes(1);
    expect(result.current.isPending("s")).toBe(false);
  });

  it("si falla, la libera y manda el error a la consola", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const d = deferred();
    const { result } = renderHook(() => useAsyncTasks());
    act(() => {
      result.current.run("x", () => d.promise);
    });
    await act(async () => d.reject(new Error("boom")));
    expect(result.current.isPending("x")).toBe(false);
    expect(error).toHaveBeenCalledWith(new Error("boom"));
    error.mockRestore();
  });

  it("al desmontar aborta la señal y no reporta el AbortError", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    let signal: AbortSignal | undefined;
    const d = deferred();
    const { result, unmount } = renderHook(() => useAsyncTasks());
    act(() => {
      result.current.run("r", (s) => {
        signal = s;
        return d.promise;
      });
    });
    unmount();
    expect(signal?.aborted).toBe(true);
    await act(async () => d.reject(new DOMException("aborted", "AbortError")));
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
