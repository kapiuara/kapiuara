import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createToastStore, TOAST_LEAVE_MS, TOAST_MAX } from "./toastStore";

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

describe("toastStore.promise: el toast de carga ya no está", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("cerrado a mano antes de que la promesa falle: el error se muestra en un toast nuevo", async () => {
    const s = createToastStore();
    let reject!: (error: unknown) => void;
    const p = new Promise<string>((_, rej) => {
      reject = rej;
    });
    s.promise(p, { loading: "Guardando", success: "Guardado", error: "No se pudo guardar" }).catch(() => {});
    const loadingId = s.getSnapshot()[0]!.id;
    s.dismiss(loadingId);
    vi.advanceTimersByTime(TOAST_LEAVE_MS);
    expect(s.getSnapshot()).toHaveLength(0);
    reject(new Error("x"));
    await flush();
    const [shown] = s.getSnapshot();
    expect(shown).toMatchObject({ message: "No se pudo guardar", tone: "danger", loading: false });
  });

  it("desalojado por toasts más nuevos: el resultado igual se muestra", async () => {
    const s = createToastStore();
    let resolve!: (value: string) => void;
    const p = new Promise<string>((res) => {
      resolve = res;
    });
    void s.promise(p, { loading: "Guardando", success: (v) => `Listo: ${v}`, error: "Falló" });
    for (let n = 0; n < TOAST_MAX; n++) s.push("info", String(n));
    expect(s.getSnapshot().some((t) => t.message === "Guardando")).toBe(false);
    resolve("ok");
    await flush();
    expect(s.getSnapshot()[0]).toMatchObject({ message: "Listo: ok", tone: "success" });
  });

  it("con el toast de carga a la vista se actualiza el mismo, sin apilar otro (comportamiento previo)", async () => {
    const s = createToastStore();
    const p = Promise.resolve("ok");
    void s.promise(p, { loading: "Guardando", success: "Guardado", error: "Falló" });
    const loadingId = s.getSnapshot()[0]!.id;
    await flush();
    expect(s.getSnapshot()).toHaveLength(1);
    expect(s.getSnapshot()[0]).toMatchObject({ id: loadingId, message: "Guardado", loading: false });
  });
});
