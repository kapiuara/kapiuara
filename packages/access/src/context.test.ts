import { describe, expect, it, vi } from "vitest";
import type { AccessSnapshot } from "./core";
import { createLatestLoader, type LoadResult } from "./context";

/** Promesa controlable desde afuera para simular respuestas que llegan en otro orden. */
const deferred = <T>() => {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const snap = (p: string): AccessSnapshot => ({ permissions: [p] });

describe("createLatestLoader", () => {
  it("entrega el snapshot del resolver", async () => {
    const onResult = vi.fn<(r: LoadResult) => void>();
    const loader = createLatestLoader(onResult);
    await loader.load(() => snap("a:x"));
    expect(onResult).toHaveBeenCalledWith({ ok: true, snapshot: snap("a:x") });
  });

  it("un resolver que rechaza entrega el error (sin rechazo sin manejar)", async () => {
    const onResult = vi.fn<(r: LoadResult) => void>();
    const loader = createLatestLoader(onResult);
    const boom = new Error("IAM caído");
    await expect(loader.load(() => Promise.reject(boom))).resolves.toBeUndefined();
    expect(onResult).toHaveBeenCalledWith({ ok: false, error: boom });
  });

  it("un resolver que tira sincrónicamente también entrega el error", async () => {
    const onResult = vi.fn<(r: LoadResult) => void>();
    const loader = createLatestLoader(onResult);
    const boom = new Error("sync");
    await loader.load(() => {
      throw boom;
    });
    expect(onResult).toHaveBeenCalledWith({ ok: false, error: boom });
  });

  it("solo aplica la última carga: una respuesta vieja que llega tarde se descarta", async () => {
    const onResult = vi.fn<(r: LoadResult) => void>();
    const loader = createLatestLoader(onResult);
    const first = deferred<AccessSnapshot>();
    const second = deferred<AccessSnapshot>();
    const p1 = loader.load(() => first.promise);
    const p2 = loader.load(() => second.promise);
    second.resolve(snap("nuevo:x"));
    await p2;
    first.resolve(snap("viejo:x"));
    await p1;
    expect(onResult).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith({ ok: true, snapshot: snap("nuevo:x") });
  });

  it("un error de una carga vieja tampoco pisa a la nueva", async () => {
    const onResult = vi.fn<(r: LoadResult) => void>();
    const loader = createLatestLoader(onResult);
    const first = deferred<AccessSnapshot>();
    const p1 = loader.load(() => first.promise);
    await loader.load(() => snap("nuevo:x"));
    first.reject(new Error("tarde"));
    await p1;
    expect(onResult).toHaveBeenCalledTimes(1);
  });

  it("después de dispose no entrega nada (desmontado)", async () => {
    const onResult = vi.fn<(r: LoadResult) => void>();
    const loader = createLatestLoader(onResult);
    const pending = deferred<AccessSnapshot>();
    const p = loader.load(() => pending.promise);
    loader.dispose();
    pending.resolve(snap("a:x"));
    await p;
    expect(onResult).not.toHaveBeenCalled();
  });
});
