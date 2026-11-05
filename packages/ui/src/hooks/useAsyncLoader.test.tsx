import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAsyncLoader, type UseAsyncLoaderOptions } from "./useAsyncLoader";

type Deferred = {
  query: string;
  signal: AbortSignal;
  resolve: (value: string[]) => void;
  reject: (reason: unknown) => void;
};

/** Loader controlable: cada llamada queda pendiente hasta resolverla a mano. */
const deferredLoader = () => {
  const calls: Deferred[] = [];
  const load = vi.fn(
    (query: string, { signal }: { signal: AbortSignal }) =>
      new Promise<string[]>((resolve, reject) => {
        calls.push({ query, signal, resolve, reject });
      })
  );
  return { calls, load };
};

type Props = Partial<UseAsyncLoaderOptions<string[]>> & { query: string };

const setup = (initial: Props, load: UseAsyncLoaderOptions<string[]>["load"]) =>
  renderHook((props: Props) => useAsyncLoader<string[]>({ enabled: true, delay: 200, load, ...props }), {
    initialProps: initial
  });

describe("useAsyncLoader", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("espera el debounce antes de llamar al loader, con la búsqueda y un `signal`", async () => {
    const { calls, load } = deferredLoader();
    const { result } = setup({ query: "ab" }, load);
    expect(result.current.loading).toBe(true);
    act(() => vi.advanceTimersByTime(199));
    expect(load).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(load).toHaveBeenCalledWith("ab", { signal: expect.any(AbortSignal) });
    await act(async () => calls[0]!.resolve(["abeja"]));
    expect(result.current.loading).toBe(false);
    expect(result.current.result).toEqual({ key: "ab", data: ["abeja"], error: false });
  });

  it("solo el último pedido escribe: una respuesta lenta vieja no pisa la nueva y queda abortada", async () => {
    const { calls, load } = deferredLoader();
    const { result, rerender } = setup({ query: "ab" }, load);
    act(() => vi.advanceTimersByTime(200));
    rerender({ query: "abc" });
    expect(calls[0]!.signal.aborted).toBe(true);
    act(() => vi.advanceTimersByTime(200));
    await act(async () => calls[1]!.resolve(["abc"]));
    await act(async () => calls[0]!.resolve(["ab viejo"]));
    expect(result.current.result).toEqual({ key: "abc", data: ["abc"], error: false });
    expect(result.current.last?.key).toBe("abc");
  });

  it("un pedido reemplazado no cambia `loading` ni deja error al fallar", async () => {
    const { calls, load } = deferredLoader();
    const { result, rerender } = setup({ query: "a" }, load);
    act(() => vi.advanceTimersByTime(200));
    rerender({ query: "ab" });
    await act(async () => calls[0]!.reject(new Error("abortado")));
    expect(result.current.last).toBeNull();
    expect(result.current.loading).toBe(true);
  });

  it("guarda el error del pedido actual y deja de cargar", async () => {
    const { calls, load } = deferredLoader();
    const { result } = setup({ query: "x" }, load);
    act(() => vi.advanceTimersByTime(200));
    await act(async () => calls[0]!.reject(new Error("500")));
    expect(result.current.loading).toBe(false);
    expect(result.current.result).toEqual({ key: "x", data: undefined, error: true });
  });

  it("un throw sincrónico del loader se trata como error", async () => {
    const load = vi.fn(() => {
      throw new Error("sync");
    });
    const { result } = setup({ query: "x" }, load);
    await act(async () => vi.advanceTimersByTime(200));
    expect(result.current.result?.error).toBe(true);
  });

  it("aborta el pedido en curso al desmontar", () => {
    const { calls, load } = deferredLoader();
    const { unmount } = setup({ query: "x" }, load);
    act(() => vi.advanceTimersByTime(200));
    unmount();
    expect(calls[0]!.signal.aborted).toBe(true);
  });

  it("deshabilitado no carga; al deshabilitar aborta y olvida un error (rehabilitar reintenta)", async () => {
    const { calls, load } = deferredLoader();
    const { result, rerender } = setup({ query: "x", enabled: false }, load);
    act(() => vi.advanceTimersByTime(500));
    expect(load).not.toHaveBeenCalled();
    rerender({ query: "x", enabled: true });
    act(() => vi.advanceTimersByTime(200));
    await act(async () => calls[0]!.reject(new Error("500")));
    expect(result.current.result?.error).toBe(true);
    rerender({ query: "x", enabled: false });
    expect(result.current.result).toBeNull();
    rerender({ query: "x", enabled: true });
    act(() => vi.advanceTimersByTime(200));
    expect(load).toHaveBeenCalledTimes(2);
    rerender({ query: "x", enabled: false });
    expect(calls[1]!.signal.aborted).toBe(true);
  });

  it("un resultado vigente no se vuelve a pedir; con `revalidate` sí, mostrando el anterior", async () => {
    const { calls, load } = deferredLoader();
    const plain = setup({ query: "x" }, load);
    act(() => vi.advanceTimersByTime(200));
    await act(async () => calls[0]!.resolve(["uno"]));
    plain.rerender({ query: "x", enabled: false });
    plain.rerender({ query: "x", enabled: true });
    act(() => vi.advanceTimersByTime(500));
    expect(load).toHaveBeenCalledTimes(1);

    const again = setup({ query: "y", revalidate: true }, load);
    act(() => vi.advanceTimersByTime(200));
    await act(async () => calls[1]!.resolve(["dos"]));
    again.rerender({ query: "y", revalidate: true, enabled: false });
    again.rerender({ query: "y", revalidate: true, enabled: true });
    expect(again.result.current.last?.data).toEqual(["dos"]);
    act(() => vi.advanceTimersByTime(200));
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("`initial` siembra el último resultado", () => {
    const { load } = deferredLoader();
    const { result } = setup({ query: "", initial: { key: "", data: [], error: false } }, load);
    expect(result.current.result).toEqual({ key: "", data: [], error: false });
    expect(result.current.loading).toBe(false);
  });

  it("`key` separa resultados aunque la búsqueda sea la misma", async () => {
    const { calls, load } = deferredLoader();
    const { result, rerender } = setup({ query: "a", key: "f1:a" }, load);
    act(() => vi.advanceTimersByTime(200));
    await act(async () => calls[0]!.resolve(["uno"]));
    rerender({ query: "a", key: "f2:a" });
    expect(result.current.result).toBeNull();
    act(() => vi.advanceTimersByTime(200));
    expect(load).toHaveBeenLastCalledWith("a", { signal: expect.any(AbortSignal) });
  });

  it("con `cache`, volver a una búsqueda ya cargada la sirve sin pedir", async () => {
    const { calls, load } = deferredLoader();
    const { result, rerender } = setup({ query: "a", cache: true }, load);
    act(() => vi.advanceTimersByTime(200));
    await act(async () => calls[0]!.resolve(["a1"]));
    rerender({ query: "b", cache: true });
    act(() => vi.advanceTimersByTime(200));
    await act(async () => calls[1]!.resolve(["b1"]));
    rerender({ query: "a", cache: true });
    expect(result.current.result).toEqual({ key: "a", data: ["a1"], error: false });
    act(() => vi.advanceTimersByTime(500));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("`reload()` aborta lo que está en vuelo, tira lo cargado y vuelve a pedir", async () => {
    const { calls, load } = deferredLoader();
    const { result } = setup({ query: "a", cache: true }, load);
    act(() => vi.advanceTimersByTime(200));
    act(() => result.current.reload());
    expect(calls[0]!.signal.aborted).toBe(true);
    act(() => vi.advanceTimersByTime(200));
    await act(async () => calls[1]!.resolve(["nuevo"]));
    expect(result.current.result?.data).toEqual(["nuevo"]);
    act(() => result.current.reload());
    expect(result.current.result).toBeNull();
    act(() => vi.advanceTimersByTime(200));
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("un `reloadKey` nuevo recarga, aunque haya un pedido en vuelo", async () => {
    const { calls, load } = deferredLoader();
    const { result, rerender } = setup({ query: "a", reloadKey: 1 }, load);
    act(() => vi.advanceTimersByTime(200));
    rerender({ query: "a", reloadKey: 2 });
    expect(calls[0]!.signal.aborted).toBe(true);
    act(() => vi.advanceTimersByTime(200));
    expect(load).toHaveBeenCalledTimes(2);
    await act(async () => calls[1]!.resolve(["ok"]));
    expect(result.current.loading).toBe(false);
  });

  it("`onLoaded` recibe lo cargado con su búsqueda, usando siempre el último callback", async () => {
    const { calls, load } = deferredLoader();
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = setup({ query: "a", onLoaded: first }, load);
    act(() => vi.advanceTimersByTime(200));
    rerender({ query: "a", onLoaded: second });
    await act(async () => calls[0]!.resolve(["a1"]));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(["a1"], "a");
  });
});
