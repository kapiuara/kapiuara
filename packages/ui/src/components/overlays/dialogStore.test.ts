import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { confirmErrorMessage, createDialogStore } from "./dialogStore";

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
  // Timers falsos: los chequeos diferidos de stores de otros tests no se cuelan en estos.
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  const tick = async () => {
    vi.advanceTimersByTime(0);
  };

  it("avisa una sola vez por consola si se encola sin ningún host suscripto", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const store = createDialogStore();
      void store.confirm({ title: "A" });
      void store.alert({ title: "B" });
      expect(warn).not.toHaveBeenCalled();
      await tick();
      void store.alert({ title: "C" });
      await tick();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain("KapiuaraDialogHost");
    } finally {
      warn.mockRestore();
    }
  });

  it("no avisa si un host se suscribe antes del tick (efecto de montaje que pide un diálogo)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const store = createDialogStore();
      void store.confirm({ title: "A" });
      store.subscribe(() => {});
      await tick();
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it("vuelve a avisar si el host se desmonta y llegan pedidos nuevos", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const store = createDialogStore();
      void store.confirm({ title: "A" });
      await tick();
      const off = store.subscribe(() => {});
      store.settle(store.getSnapshot().dialog!.id, false);
      off();
      void store.confirm({ title: "B" });
      await tick();
      expect(warn).toHaveBeenCalledTimes(2);
    } finally {
      warn.mockRestore();
    }
  });

  it("con un host suscripto no avisa", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const store = createDialogStore();
      store.subscribe(() => {});
      void store.confirm({ title: "A" });
      await tick();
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

describe("createDialogStore · un diálogo cierra las cargas", () => {
  it.each(["confirm", "alert"] as const)("abrir un %s cierra todas las cargas abiertas", (kind) => {
    const store = createDialogStore();
    const a = store.loading("A");
    store.loading("B");
    void store[kind]({ title: "Listo" });
    expect(store.getSnapshot().loading).toBeNull();
    // Los handles de cargas cerradas quedan sin efecto.
    a.update("Tarde");
    a.close();
    expect(store.getSnapshot().loading).toBeNull();
    expect(store.getSnapshot().dialog?.options.title).toBe("Listo");
  });

  it("loading → tarea → aviso de éxito no deja ninguna carga (y run cierra sin efecto)", async () => {
    const store = createDialogStore();
    let done!: Promise<void>;
    await store.run(async () => {
      done = store.alert({ title: "Guardado", variant: "success" });
    });
    expect(store.getSnapshot().loading).toBeNull();
    expect(store.getSnapshot().dialog?.options.title).toBe("Guardado");
    store.settle(store.getSnapshot().dialog!.id, false);
    await expect(done).resolves.toBeUndefined();
  });

  it("run sigue abierto (oculto) durante un confirm encolado en su tarea y vuelve al responderlo", async () => {
    const store = createDialogStore();
    let saved = false;
    const done = store.run(async () => {
      const ok = store.confirm({ title: "¿Guardar?" });
      expect(store.getSnapshot().loading).toEqual({ message: "Guardando…" });
      store.settle(store.getSnapshot().dialog!.id, true);
      if (await ok) {
        expect(store.getSnapshot().loading).toEqual({ message: "Guardando…" });
        saved = true;
      }
    }, "Guardando…");
    await done;
    expect(saved).toBe(true);
    expect(store.getSnapshot().loading).toBeNull();
  });

  it("closeAll también cierra la carga de un run en curso; el finally de run cierra sin efecto", async () => {
    const store = createDialogStore();
    let finish: () => void = () => {};
    const done = store.run(new Promise<void>((r) => (finish = r)), "Guardando…");
    void store.alert({ title: "Error" });
    store.closeAll();
    expect(store.getSnapshot()).toEqual({ dialog: null, loading: null });
    finish();
    await done;
    expect(store.getSnapshot().loading).toBeNull();
  });

  it("una carga abierta con un diálogo visible queda en el snapshot y sigue tras cerrarlo", () => {
    const store = createDialogStore();
    void store.confirm({ title: "¿Seguir?" });
    const h = store.loading("Procesando…");
    expect(store.getSnapshot().loading).toEqual({ message: "Procesando…" });
    store.settle(store.getSnapshot().dialog!.id, true);
    expect(store.getSnapshot().dialog).toBeNull();
    expect(store.getSnapshot().loading).toEqual({ message: "Procesando…" });
    h.close();
    expect(store.getSnapshot().loading).toBeNull();
  });
});

describe("createDialogStore · closeAll", () => {
  it("resuelve la cola como cerrada (confirm false, alert undefined) y cierra las cargas", async () => {
    const store = createDialogStore();
    const yes = store.confirm({ title: "A" });
    const info = store.alert({ title: "B" });
    const h = store.loading("C");
    const listener = vi.fn();
    store.subscribe(listener);
    store.closeAll();
    await expect(yes).resolves.toBe(false);
    await expect(info).resolves.toBeUndefined();
    expect(store.getSnapshot()).toEqual({ dialog: null, loading: null });
    expect(listener).toHaveBeenCalledTimes(1);
    h.close();
    store.closeAll();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("confirmErrorMessage", () => {
  it.each([
    [new Error("Sin conexión"), "Sin conexión"],
    ["Fallo del servidor", "Fallo del servidor"],
    [404, null],
    [{ message: "x" }, null],
    [Object.create(null) as unknown, null],
    [new Error(""), null],
    [undefined, null],
    [null, null],
    ["", null]
  ] as const)("%s → %s", (error, expected) => {
    expect(confirmErrorMessage(error)).toBe(expected);
  });
});
