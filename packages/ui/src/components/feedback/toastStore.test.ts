import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createToastStore,
  TOAST_ACTION_DURATION,
  TOAST_DEFAULT_DURATION,
  TOAST_LEAVE_MS,
  TOAST_MAX
} from "./toastStore";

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

  it("remove saca al toast apenas termina su animación de salida, sin esperar el fallback", () => {
    const s = createToastStore();
    const id = s.push("info", "x");
    s.dismiss(id);
    s.remove(id);
    expect(s.getSnapshot()).toHaveLength(0);
  });

  it("remove ignora toasts que no están saliendo (p. ej. el animationend de la entrada)", () => {
    const s = createToastStore();
    const id = s.push("info", "x");
    s.remove(id);
    expect(s.getSnapshot()).toHaveLength(1);
  });

  it("el fallback de salida es inyectable", () => {
    const s = createToastStore({ leaveFallbackMs: 50 });
    const id = s.push("info", "x");
    s.dismiss(id);
    vi.advanceTimersByTime(49);
    expect(s.getSnapshot()).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(s.getSnapshot()).toHaveLength(0);
  });

  it("unsubscribe deja de notificar", () => {
    const s = createToastStore();
    const l = vi.fn();
    s.subscribe(l)();
    s.push("info", "x");
    expect(l).not.toHaveBeenCalled();
  });

  it("la duración como número sigue funcionando (firma previa)", () => {
    const s = createToastStore();
    s.push("info", "x", 500);
    vi.advanceTimersByTime(499);
    expect(s.getSnapshot()[0]?.leaving).toBe(false);
    vi.advanceTimersByTime(1);
    expect(s.getSnapshot()[0]?.leaving).toBe(true);
  });

  it("sin opciones usa la duración por defecto y no trae acción", () => {
    const s = createToastStore();
    s.push("info", "x");
    expect(s.getSnapshot()[0]?.action).toBeUndefined();
    vi.advanceTimersByTime(TOAST_DEFAULT_DURATION);
    expect(s.getSnapshot()[0]?.leaving).toBe(true);
  });

  it("opciones: guarda la acción y, sin duración, espera TOAST_ACTION_DURATION", () => {
    const s = createToastStore();
    const onClick = vi.fn();
    s.push("success", "Creado", { action: { label: "Ver", onClick } });
    expect(s.getSnapshot()[0]?.action).toEqual({ label: "Ver", onClick });
    vi.advanceTimersByTime(TOAST_DEFAULT_DURATION);
    expect(s.getSnapshot()[0]?.leaving).toBe(false);
    vi.advanceTimersByTime(TOAST_ACTION_DURATION - TOAST_DEFAULT_DURATION);
    expect(s.getSnapshot()[0]?.leaving).toBe(true);
  });

  it("opciones: `duration` explícita gana también con acción", () => {
    const s = createToastStore();
    s.push("info", "x", { duration: 300, action: { label: "Deshacer", onClick: () => {} } });
    vi.advanceTimersByTime(300);
    expect(s.getSnapshot()[0]?.leaving).toBe(true);
  });
});
