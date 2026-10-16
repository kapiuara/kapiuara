import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createToastStore, TOAST_LEAVE_MS, TOAST_MAX } from "./toastStore";

describe("toastStore", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("push devuelve ids crecientes y apila el más nuevo primero", () => {
    const s = createToastStore();
    const a = s.push("success", "a");
    const b = s.push("warning", "b");
    expect(b).toBeGreaterThan(a);
    expect(s.getSnapshot().map((t) => t.message)).toEqual(["b", "a"]);
    expect(s.getSnapshot()[0]?.variant).toBe("warning");
  });

  it("limita a TOAST_MAX", () => {
    const s = createToastStore();
    for (let n = 0; n < TOAST_MAX + 3; n++) s.push("info", String(n));
    expect(s.getSnapshot()).toHaveLength(TOAST_MAX);
  });

  it("auto-cierra: leaving y luego se elimina", () => {
    const s = createToastStore();
    s.push("info", "x", 1000);
    vi.advanceTimersByTime(1000);
    expect(s.getSnapshot()[0]?.leaving).toBe(true);
    vi.advanceTimersByTime(TOAST_LEAVE_MS);
    expect(s.getSnapshot()).toHaveLength(0);
  });

  it("dismiss manual y notifica con snapshot nuevo", () => {
    const s = createToastStore();
    const l = vi.fn();
    s.subscribe(l);
    const id = s.push("error", "x");
    const before = s.getSnapshot();
    s.dismiss(id);
    expect(s.getSnapshot()).not.toBe(before);
    expect(l).toHaveBeenCalledTimes(2);
    s.dismiss(9999); // inexistente: no-op
    expect(l).toHaveBeenCalledTimes(2);
  });

  it("unsubscribe deja de notificar", () => {
    const s = createToastStore();
    const l = vi.fn();
    s.subscribe(l)();
    s.push("info", "x");
    expect(l).not.toHaveBeenCalled();
  });
});
