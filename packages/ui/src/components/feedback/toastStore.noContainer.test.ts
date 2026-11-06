import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createToastStore } from "./toastStore";

describe("toastStore: aviso cuando no hay ningún KapiToastContainer montado", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("avisa una sola vez por consola si nadie se suscribió al mostrar un toast", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = createToastStore();
    store.show({ title: "Guardado" });
    store.show({ title: "Otro" });
    vi.advanceTimersByTime(0);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain("KapiToastContainer");
    store.show({ title: "Uno más" });
    vi.advanceTimersByTime(0);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("no avisa si el contenedor se suscribe antes del chequeo diferido (toast mostrado antes de montar)", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = createToastStore();
    store.show({ title: "Temprano" });
    const unsubscribe = store.subscribe(() => {});
    vi.advanceTimersByTime(0);
    expect(warn).not.toHaveBeenCalled();
    unsubscribe();
  });

  it("con un contenedor suscripto no avisa y el toast queda en el snapshot como antes", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = createToastStore();
    const unsubscribe = store.subscribe(() => {});
    const id = store.show({ title: "Guardado" });
    vi.advanceTimersByTime(0);
    expect(warn).not.toHaveBeenCalled();
    expect(store.getSnapshot().map((t) => t.id)).toEqual([id]);
    unsubscribe();
  });
});
