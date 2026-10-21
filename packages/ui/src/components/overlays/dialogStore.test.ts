import { describe, expect, it, vi } from "vitest";
import { createDialogStore } from "./dialogStore";

describe("createDialogStore · cola de diálogos", () => {
  it("muestra un diálogo por vez, en orden FIFO", () => {
    const store = createDialogStore();
    void store.confirm({ title: "Primero" });
    void store.alert({ title: "Segundo" });
    const first = store.getSnapshot().dialog;
    expect(first?.kind).toBe("confirm");
    expect(first?.options.title).toBe("Primero");

    store.settle(first!.id, false);
    const second = store.getSnapshot().dialog;
    expect(second?.kind).toBe("alert");
    expect(second?.options.title).toBe("Segundo");

    store.settle(second!.id, true);
    expect(store.getSnapshot().dialog).toBeNull();
  });

  it("confirm resuelve true al confirmar y false ante cualquier cierre", async () => {
    const store = createDialogStore();
    const yes = store.confirm({ title: "¿Seguir?" });
    store.settle(store.getSnapshot().dialog!.id, true);
    await expect(yes).resolves.toBe(true);

    const no = store.confirm({ title: "¿Seguir?" });
    store.settle(store.getSnapshot().dialog!.id, false);
    await expect(no).resolves.toBe(false);
  });

  it("alert resuelve undefined al cerrarse", async () => {
    const store = createDialogStore();
    const done = store.alert({ title: "Listo", variant: "success" });
    store.settle(store.getSnapshot().dialog!.id, false);
    await expect(done).resolves.toBeUndefined();
  });

  it("settle con un id que no es la cabeza (o repetido) no hace nada", async () => {
    const store = createDialogStore();
    const a = store.confirm({ title: "A" });
    void store.confirm({ title: "B" });
    const head = store.getSnapshot().dialog!;
    store.settle(head.id, true);
    store.settle(head.id, false);
    await expect(a).resolves.toBe(true);
    expect(store.getSnapshot().dialog?.options.title).toBe("B");
    store.settle(9999, true);
    expect(store.getSnapshot().dialog?.options.title).toBe("B");
  });

  it("los pedidos hechos antes de suscribirse quedan en la cola", () => {
    const store = createDialogStore();
    void store.confirm({ title: "Temprano" });
    const listener = vi.fn();
    store.subscribe(listener);
    expect(store.getSnapshot().dialog?.options.title).toBe("Temprano");
    store.settle(store.getSnapshot().dialog!.id, true);
    expect(listener).toHaveBeenCalled();
  });

  it("el snapshot es estable entre cambios y la desuscripción corta los avisos", () => {
    const store = createDialogStore();
    const listener = vi.fn();
    const off = store.subscribe(listener);
    expect(store.getSnapshot()).toBe(store.getSnapshot());
    void store.alert({ title: "X" });
    expect(listener).toHaveBeenCalledTimes(1);
    off();
    store.settle(store.getSnapshot().dialog!.id, true);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("createDialogStore · sin host y suscriptores que fallan", () => {
  it("avisa una sola vez por consola si se encola sin ningún host suscripto", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const store = createDialogStore();
      void store.confirm({ title: "A" });
      void store.alert({ title: "B" });
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain("CapyDialogHost");
    } finally {
      warn.mockRestore();
    }
  });

  it("con un host suscripto no avisa", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const store = createDialogStore();
      store.subscribe(() => {});
      void store.confirm({ title: "A" });
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it("settle resuelve la promesa antes de avisar: un suscriptor que lanza no la pierde", async () => {
    const store = createDialogStore();
    const result = store.confirm({ title: "A" });
    store.subscribe(() => {
      throw new Error("suscriptor roto");
    });
    expect(() => store.settle(store.getSnapshot().dialog!.id, true)).toThrow("suscriptor roto");
    await expect(result).resolves.toBe(true);
  });
});

describe("createDialogStore · carga", () => {
  it("sin cargas abiertas el snapshot de carga es null", () => {
    expect(createDialogStore().getSnapshot().loading).toBeNull();
  });

  it("abre, actualiza y cierra; cerrar dos veces no hace nada", () => {
    const store = createDialogStore();
    const h = store.loading("Guardando…");
    expect(store.getSnapshot().loading).toEqual({ message: "Guardando…" });
    h.update("Casi…");
    expect(store.getSnapshot().loading).toEqual({ message: "Casi…" });
    h.close();
    expect(store.getSnapshot().loading).toBeNull();
    const other = store.loading("Otra");
    h.close();
    expect(store.getSnapshot().loading).toEqual({ message: "Otra" });
    other.close();
    h.update("Tarde");
    expect(store.getSnapshot().loading).toBeNull();
  });

  it("sin mensaje queda message undefined (el host usa el label por defecto)", () => {
    const store = createDialogStore();
    store.loading();
    expect(store.getSnapshot().loading).toEqual({ message: undefined });
  });

  it("con varias cargas sigue visible mientras quede una y muestra la más reciente abierta", () => {
    const store = createDialogStore();
    const a = store.loading("A");
    const b = store.loading("B");
    expect(store.getSnapshot().loading?.message).toBe("B");
    a.update("A2");
    expect(store.getSnapshot().loading?.message).toBe("B");
    b.close();
    expect(store.getSnapshot().loading?.message).toBe("A2");
    a.close();
    expect(store.getSnapshot().loading).toBeNull();
  });

  it("run cierra la carga al terminar y devuelve el valor de la tarea", async () => {
    const store = createDialogStore();
    let resolveTask: (v: number) => void = () => {};
    const p = store.run(new Promise<number>((r) => (resolveTask = r)), "Procesando…");
    expect(store.getSnapshot().loading?.message).toBe("Procesando…");
    resolveTask(42);
    await expect(p).resolves.toBe(42);
    expect(store.getSnapshot().loading).toBeNull();
  });

  it("run acepta una función y cierra aunque la tarea falle (también si lanza sincrónico)", async () => {
    const store = createDialogStore();
    await expect(store.run(() => Promise.reject(new Error("falló")))).rejects.toThrow("falló");
    expect(store.getSnapshot().loading).toBeNull();
    await expect(
      store.run(() => {
        throw new Error("sync");
      })
    ).rejects.toThrow("sync");
    expect(store.getSnapshot().loading).toBeNull();
  });
});
