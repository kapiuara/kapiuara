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
    expect(s.getSnapshot()[0]?.tone).toBe("warning");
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

  it("un toast de error no se cierra solo por defecto: queda hasta que lo cierran", () => {
    const s = createToastStore();
    s.push("danger", "falló");
    s.show({ tone: "danger", title: "falló también" });
    expect(s.getSnapshot().map((t) => t.duration)).toEqual([null, null]);
    vi.advanceTimersByTime(TOAST_DEFAULT_DURATION * 10);
    expect(s.getSnapshot().every((t) => !t.leaving)).toBe(true);
  });

  it("un error con duración explícita sí se cierra; los demás tonos conservan la suya", () => {
    const s = createToastStore();
    s.push("danger", "breve", 1000);
    s.push("success", "ok");
    s.push("info", "info");
    s.push("warning", "ojo");
    expect(s.getSnapshot().map((t) => [t.tone, t.duration])).toEqual([
      ["warning", TOAST_DEFAULT_DURATION],
      ["info", TOAST_DEFAULT_DURATION],
      ["success", TOAST_DEFAULT_DURATION],
      ["danger", 1000]
    ]);
    vi.advanceTimersByTime(1000);
    expect(s.getSnapshot().find((t) => t.tone === "danger")?.leaving).toBe(true);
  });

  it("promise rechazada: el error queda hasta que lo cierran", async () => {
    const s = createToastStore();
    const out = s.promise(Promise.reject(new Error("x")), { loading: "…", success: "ok", error: "Falló" });
    await expect(out).rejects.toThrow("x");
    await Promise.resolve();
    expect(s.getSnapshot()[0]).toMatchObject({ tone: "danger", duration: null });
    vi.advanceTimersByTime(TOAST_DEFAULT_DURATION * 10);
    expect(s.getSnapshot()[0]?.leaving).toBe(false);
  });

  it("dismiss manual y notifica con snapshot nuevo", () => {
    const s = createToastStore();
    const l = vi.fn();
    s.subscribe(l);
    const id = s.push("danger", "x");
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

  it("duración null o Infinity: persistente hasta cerrarlo (Infinity ya no cierra al instante)", () => {
    const s = createToastStore();
    const a = s.push("info", "a", { duration: Infinity });
    s.show({ title: "b", duration: null });
    vi.advanceTimersByTime(10 * 60_000);
    expect(s.getSnapshot().every((t) => !t.leaving)).toBe(true);
    expect(s.getSnapshot().map((t) => t.duration)).toEqual([null, null]);
    s.dismiss(a);
    expect(s.getSnapshot().find((t) => t.id === a)?.leaving).toBe(true);
  });

  it("show: forma objeto con título, descripción y tono (info por defecto); devuelve el id", () => {
    const s = createToastStore();
    const id = s.show({ title: "Guardado", description: "Los cambios ya están en el legajo." });
    const t = s.getSnapshot()[0]!;
    expect(t).toMatchObject({
      id,
      tone: "info",
      message: "Guardado",
      description: "Los cambios ya están en el legajo.",
      loading: false,
      duration: TOAST_DEFAULT_DURATION
    });
    s.show({ tone: "danger", title: "x" });
    expect(s.getSnapshot()[0]).toMatchObject({ tone: "danger" });
  });

  it("show con un id existente lo actualiza en vez de apilar otro", () => {
    const s = createToastStore();
    s.show({ id: 42, title: "Guardando…", duration: null });
    const id = s.show({ id: 42, tone: "success", title: "Guardado" });
    expect(id).toBe(42);
    expect(s.getSnapshot()).toHaveLength(1);
    expect(s.getSnapshot()[0]).toMatchObject({ tone: "success", message: "Guardado" });
    // Un id propio no choca con los automáticos.
    expect(s.push("info", "otro")).toBeGreaterThan(42);
  });

  it("update cambia tono, título y descripción, y reinicia el timer si cambia la duración", () => {
    const s = createToastStore();
    const id = s.push("info", "Subiendo", 1000);
    vi.advanceTimersByTime(900);
    s.update(id, { tone: "warning", title: "Lento", description: "Sigue subiendo" });
    expect(s.getSnapshot()[0]).toMatchObject({
      tone: "warning",
      message: "Lento",
      description: "Sigue subiendo"
    });
    // Sin `duration` en el parche, el timer sigue su curso.
    vi.advanceTimersByTime(100);
    expect(s.getSnapshot()[0]?.leaving).toBe(true);

    const b = s.push("info", "b", 1000);
    vi.advanceTimersByTime(900);
    s.update(b, { duration: 500 });
    vi.advanceTimersByTime(499);
    expect(s.getSnapshot().find((t) => t.id === b)?.leaving).toBe(false);
    vi.advanceTimersByTime(1);
    expect(s.getSnapshot().find((t) => t.id === b)?.leaving).toBe(true);
  });

  it("update a duración null lo vuelve persistente; sobre un id inexistente no hace nada", () => {
    const s = createToastStore();
    const id = s.push("info", "x", 1000);
    s.update(id, { duration: null });
    vi.advanceTimersByTime(60_000);
    expect(s.getSnapshot()[0]?.leaving).toBe(false);
    const l = vi.fn();
    s.subscribe(l);
    s.update(999, { title: "nada" });
    expect(l).not.toHaveBeenCalled();
  });

  it("promise: toast de carga persistente que pasa a success con el valor", async () => {
    const s = createToastStore();
    let resolve!: (v: number) => void;
    const p = new Promise<number>((r) => (resolve = r));
    const out = s.promise(p, {
      loading: "Guardando…",
      success: (n) => ({ title: `Guardados ${n}`, description: "Listo" }),
      error: "No se pudo"
    });
    expect(out).toBe(p);
    expect(s.getSnapshot()[0]).toMatchObject({
      tone: "info",
      loading: true,
      message: "Guardando…",
      duration: null
    });
    vi.advanceTimersByTime(60_000);
    expect(s.getSnapshot()[0]?.leaving).toBe(false);
    resolve(3);
    await p;
    await Promise.resolve();
    expect(s.getSnapshot()[0]).toMatchObject({
      tone: "success",
      loading: false,
      message: "Guardados 3",
      description: "Listo",
      duration: TOAST_DEFAULT_DURATION
    });
    vi.advanceTimersByTime(TOAST_DEFAULT_DURATION);
    expect(s.getSnapshot()[0]?.leaving).toBe(true);
  });

  it("promise: al rechazar pasa a danger con el mensaje del error", async () => {
    const s = createToastStore();
    const p = Promise.reject(new Error("timeout"));
    const out = s.promise(p, {
      loading: "Enviando…",
      success: "Enviado",
      error: (e) => `Falló: ${(e as Error).message}`
    });
    await expect(out).rejects.toThrow("timeout");
    await Promise.resolve();
    expect(s.getSnapshot()[0]).toMatchObject({ tone: "danger", loading: false, message: "Falló: timeout" });
  });

  it("pause congela los timers (conserva lo que faltaba) y resume los retoma; los nuevos también esperan", () => {
    const s = createToastStore();
    s.push("info", "a", 1000);
    vi.advanceTimersByTime(600);
    s.pause();
    s.push("info", "b", 300);
    vi.advanceTimersByTime(5000);
    expect(s.getSnapshot().every((t) => !t.leaving)).toBe(true);
    s.resume();
    vi.advanceTimersByTime(299);
    expect(s.getSnapshot().map((t) => t.leaving)).toEqual([false, false]);
    vi.advanceTimersByTime(1);
    expect(s.getSnapshot().map((t) => t.leaving)).toEqual([true, false]);
    vi.advanceTimersByTime(100);
    expect(s.getSnapshot().map((t) => t.leaving)).toEqual([true, true]);
  });
});
