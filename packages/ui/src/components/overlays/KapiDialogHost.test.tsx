import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderKapi } from "../../test/renderKapi";
import { KapiDialogHost } from "./KapiDialogHost";
import {
  kapiAlertDialog,
  kapiCloseDialogs,
  kapiConfirm,
  kapiLoading,
  createDialogStore,
  dialogStore
} from "./dialogStore";

// Cada test usa un store propio: nada queda pendiente en el global entre tests.
const setup = () => {
  const store = createDialogStore();
  const view = renderKapi(<KapiDialogHost store={store} />);
  return { store, ...view };
};

describe("KapiDialogHost (DOM)", () => {
  it("confirm resuelve true al confirmar", async () => {
    const { store, user } = setup();
    let result!: Promise<boolean>;
    act(() => {
      result = store.confirm({
        tone: "danger",
        title: "¿Eliminar a Ana?",
        message: "No se puede deshacer."
      });
    });
    expect(screen.getByRole("dialog", { name: "¿Eliminar a Ana?" })).toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    await expect(result).resolves.toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("confirm resuelve false con Escape", async () => {
    const { store, user } = setup();
    let result!: Promise<boolean>;
    act(() => {
      result = store.confirm({ title: "¿Seguir?", tone: "warning", confirmLabel: "Sí, seguir" });
    });
    expect(screen.getByRole("button", { name: "Sí, seguir" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await expect(result).resolves.toBe(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("acceptLabel cambia el texto del botón del aviso", () => {
    const { store } = setup();
    act(() => {
      void store.alert({ title: "Aviso", acceptLabel: "Entendido" });
    });
    expect(screen.getByRole("button", { name: "Entendido" })).toBeInTheDocument();
  });

  it("abrir una confirmación cierra la carga abierta y no vuelve al responderla", async () => {
    const { store, user } = setup();
    let result!: Promise<boolean>;
    act(() => {
      store.loading("Procesando…");
      result = store.confirm({ title: "¿Seguir?" });
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    // «¿Seguir?» no borra nada, así que su botón dice «Sí»: es el default neutro, y es justo el
    // caso por el que el default dejó de ser `danger`. Los dos confirms de este archivo que SÍ
    // borran pasan `tone: "danger"` y siguen diciendo «Eliminar».
    await user.click(screen.getByRole("button", { name: "Sí" }));
    await expect(result).resolves.toBe(true);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("una carga abierta con un diálogo visible se muestra al cerrarlo", async () => {
    const { store, user } = setup();
    let handle!: ReturnType<typeof store.loading>;
    act(() => {
      void store.alert({ title: "Aviso" });
      handle = store.loading("Guardando…");
    });
    // La capa bloqueante no se dibuja encima del aviso.
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Aceptar" }));
    expect(screen.getByRole("status")).toHaveTextContent("Guardando…");
    act(() => handle.close());
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("onConfirm asíncrono: botones deshabilitados y Escape bloqueado hasta resolver; resuelve true y cierra", async () => {
    const { store, user } = setup();
    let finish: () => void = () => {};
    let result!: Promise<boolean>;
    act(() => {
      result = store.confirm({
        title: "¿Enviar?",
        tone: "question",
        onConfirm: () => new Promise<void>((r) => (finish = r))
      });
    });
    const confirm = screen.getByRole("button", { name: "Sí" });
    await user.click(confirm);
    expect(confirm).toHaveAttribute("aria-disabled", "true");
    expect(confirm).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { name: "¿Enviar?" })).toBeInTheDocument();
    await act(async () => {
      finish();
      await result;
    });
    await expect(result).resolves.toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("onConfirm que falla deja el diálogo abierto con el error; reintentar con éxito resuelve true", async () => {
    const { store, user } = setup();
    let attempts = 0;
    let result!: Promise<boolean>;
    act(() => {
      result = store.confirm({
        title: "¿Guardar?",
        tone: "success",
        onConfirm: async () => {
          attempts += 1;
          if (attempts === 1) throw new Error("Sin conexión");
        }
      });
    });
    await user.click(screen.getByRole("button", { name: "Aceptar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sin conexión");
    expect(screen.getByRole("button", { name: "Aceptar" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Aceptar" }));
    await expect(result).resolves.toBe(true);
    expect(attempts).toBe(2);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("onConfirm que falla sin mensaje muestra el texto por defecto; cancelar resuelve false", async () => {
    const { store, user, container } = setup();
    let result!: Promise<boolean>;
    act(() => {
      result = store.confirm({
        tone: "danger",
        title: "¿Borrar?",
        onConfirm: () => Promise.reject(undefined)
      });
    });
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo completar la acción");
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await expect(result).resolves.toBe(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("alert enfoca su único botón y se resuelve al cerrarse", async () => {
    const { store, user } = setup();
    let done!: Promise<void>;
    act(() => {
      done = store.alert({ title: "Guardado", message: "Los cambios quedaron.", tone: "success" });
    });
    expect(screen.getByRole("dialog", { name: "Guardado" })).toBeInTheDocument();
    const accept = screen.getByRole("button", { name: "Aceptar" });
    expect(accept).toHaveFocus();
    await user.click(accept);
    await expect(done).resolves.toBeUndefined();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("muestra la cola de a uno: el segundo aparece al cerrar el primero", async () => {
    const { store, user } = setup();
    act(() => {
      void store.alert({ title: "Primero" });
      void store.confirm({ title: "Segundo" });
    });
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "Primero" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Aceptar" }));
    expect(screen.getByRole("dialog", { name: "Segundo" })).toBeInTheDocument();
  });

  it("los pedidos hechos antes de montar el host se muestran al montarlo", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const store = createDialogStore();
      void store.alert({ title: "Temprano" });
      renderKapi(<KapiDialogHost store={store} />);
      expect(screen.getByRole("dialog", { name: "Temprano" })).toBeInTheDocument();
      // El host se suscribió antes del chequeo diferido: no hay aviso falso.
      await new Promise((r) => setTimeout(r, 0));
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it("la carga muestra su mensaje en un status, lo actualiza y desaparece al cerrar", async () => {
    const { store, user } = setup();
    let handle!: ReturnType<typeof store.loading>;
    act(() => {
      handle = store.loading();
    });
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    act(() => handle.update("Guardando…"));
    expect(screen.getByRole("status")).toHaveTextContent("Guardando…");
    // Bloqueante: Escape no la cierra.
    await user.keyboard("{Escape}");
    expect(screen.getByRole("status")).toBeInTheDocument();
    act(() => handle.close());
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("labels cambia el botón de los avisos y el mensaje de carga por defecto", async () => {
    const store = createDialogStore();
    const { user } = renderKapi(
      <KapiDialogHost store={store} labels={{ accept: "Entendido", loading: "Un momento…" }} />
    );
    act(() => {
      void store.alert({ title: "Aviso" });
      store.loading();
    });
    await user.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.getByRole("status")).toHaveTextContent("Un momento…");
  });

  it("abierto no tiene violaciones de axe", async () => {
    const { store, container } = setup();
    act(() => {
      void store.alert({ title: "Error al guardar", message: "Reintenta.", tone: "danger" });
    });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("la carga abierta no tiene violaciones de axe", async () => {
    const { store, container } = setup();
    act(() => {
      store.loading("Procesando…");
    });
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("KapiDialogHost con el store global (API pública)", () => {
  afterEach(() => {
    // El store global persiste entre tests: se vacía la cola para no filtrar pedidos.
    act(() => {
      for (let head = dialogStore.getSnapshot().dialog; head; head = dialogStore.getSnapshot().dialog)
        dialogStore.settle(head.id, false);
    });
  });

  it("kapiConfirm se muestra en el host sin store y resuelve true al confirmar", async () => {
    const { user } = renderKapi(<KapiDialogHost />);
    let result!: Promise<boolean>;
    act(() => {
      result = kapiConfirm({ title: "¿Archivar?", tone: "warning" });
    });
    await user.click(screen.getByRole("button", { name: "Continuar" }));
    await expect(result).resolves.toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("kapiLoading.run muestra la carga mientras corre la tarea y la cierra al terminar", async () => {
    renderKapi(<KapiDialogHost />);
    let finish: (v: string) => void = () => {};
    let result!: Promise<string>;
    act(() => {
      result = kapiLoading.run(new Promise<string>((r) => (finish = r)), "Guardando…");
    });
    expect(screen.getByRole("status")).toHaveTextContent("Guardando…");
    await act(async () => {
      finish("ok");
      await result;
    });
    await expect(result).resolves.toBe("ok");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("kapiCloseDialogs cierra el diálogo visible, vacía la cola y cierra las cargas", async () => {
    renderKapi(<KapiDialogHost />);
    let first!: Promise<boolean>;
    let second!: Promise<void>;
    act(() => {
      first = kapiConfirm({ title: "¿Uno?" });
      second = kapiAlertDialog({ title: "Dos" });
      kapiLoading("Tres");
    });
    expect(screen.getByRole("dialog", { name: "¿Uno?" })).toBeInTheDocument();
    act(() => kapiCloseDialogs());
    await expect(first).resolves.toBe(false);
    await expect(second).resolves.toBeUndefined();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
