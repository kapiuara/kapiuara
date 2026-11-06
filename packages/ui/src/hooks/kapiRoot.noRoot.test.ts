import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const load = async () => {
  vi.resetModules();
  return import("./kapiRoot");
};

describe("resolveKapiRoot: aviso cuando el documento no tiene ninguna raíz `.kapi`", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = "";
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("sin raíz devuelve `body` (como antes) y avisa una sola vez por consola", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { resolveKapiRoot } = await load();
    expect(resolveKapiRoot()).toBe(document.body);
    expect(resolveKapiRoot()).toBe(document.body);
    vi.advanceTimersByTime(0);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain(".kapi");
    resolveKapiRoot();
    vi.advanceTimersByTime(0);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("no avisa si la raíz aparece antes del chequeo diferido (overlay abierto en el primer render)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { resolveKapiRoot } = await load();
    expect(resolveKapiRoot()).toBe(document.body);
    const root = document.createElement("div");
    root.className = "kapi";
    document.body.append(root);
    vi.advanceTimersByTime(0);
    expect(warn).not.toHaveBeenCalled();
    expect(resolveKapiRoot()).toBe(root);
  });

  it("con raíz no avisa", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const root = document.createElement("div");
    root.className = "kapi";
    document.body.append(root);
    const { resolveKapiRoot } = await load();
    expect(resolveKapiRoot()).toBe(root);
    vi.advanceTimersByTime(0);
    expect(warn).not.toHaveBeenCalled();
  });
});
