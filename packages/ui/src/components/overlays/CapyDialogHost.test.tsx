import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "../../test/axe";
import { renderSuave } from "../../test/renderSuave";
import { CapyDialogHost } from "./CapyDialogHost";
import { capyConfirm, capyLoading, createDialogStore, dialogStore } from "./dialogStore";

// Cada test usa un store propio: nada queda pendiente en el global entre tests.
const setup = () => {
  const store = createDialogStore();
  const view = renderSuave(<CapyDialogHost store={store} />);
  return { store, ...view };
};

describe("CapyDialogHost (DOM)", () => {
  it("confirm resuelve true al confirmar", async () => {
    const { store, user } = setup();
    let result!: Promise<boolean>;
    act(() => {
      result = store.confirm({ title: "¿Eliminar a Ana?", message: "No se puede deshacer." });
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
      result = store.confirm({ title: "¿Seguir?", variant: "warning", confirmLabel: "Sí, seguir" });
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

  it("con una carga abierta, la confirmación se puede responder y la carga vuelve al vaciarse la cola", async () => {
    const { store, user } = setup();
    let handle!: ReturnType<typeof store.loading>;
    let result!: Promise<boolean>;
    act(() => {
      handle = store.loading("Procesando…");
      result = store.confirm({ title: "¿Seguir?" });
    });
    // La capa bloqueante no se dibuja encima de la confirmación.
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    await expect(result).resolves.toBe(true);
    expect(screen.getByRole("status")).toHaveTextContent("Procesando…");
    act(() => handle.close());
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("alert enfoca su único botón y se resuelve al cerrarse", async () => {
    const { store, user } = setup();
    let done!: Promise<void>;
    act(() => {
      done = store.alert({ title: "Guardado", message: "Los cambios quedaron.", variant: "success" });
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
      renderSuave(<CapyDialogHost store={store} />);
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
    const { user } = renderSuave(
      <CapyDialogHost store={store} labels={{ accept: "Entendido", loading: "Un momento…" }} />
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
      void store.alert({ title: "Error al guardar", message: "Reintenta.", variant: "error" });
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

describe("CapyDialogHost con el store global (API pública)", () => {
  afterEach(() => {
    // El store global persiste entre tests: se vacía la cola para no filtrar pedidos.
    act(() => {
      for (let head = dialogStore.getSnapshot().dialog; head; head = dialogStore.getSnapshot().dialog)
        dialogStore.settle(head.id, false);
    });
  });

  it("capyConfirm se muestra en el host sin store y resuelve true al confirmar", async () => {
    const { user } = renderSuave(<CapyDialogHost />);
    let result!: Promise<boolean>;
    act(() => {
      result = capyConfirm({ title: "¿Archivar?", variant: "warning" });
    });
    await user.click(screen.getByRole("button", { name: "Continuar" }));
    await expect(result).resolves.toBe(true);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("capyLoading.run muestra la carga mientras corre la tarea y la cierra al terminar", async () => {
    renderSuave(<CapyDialogHost />);
    let finish: (v: string) => void = () => {};
    let result!: Promise<string>;
    act(() => {
      result = capyLoading.run(new Promise<string>((r) => (finish = r)), "Guardando…");
    });
    expect(screen.getByRole("status")).toHaveTextContent("Guardando…");
    await act(async () => {
      finish("ok");
      await result;
    });
    await expect(result).resolves.toBe("ok");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
