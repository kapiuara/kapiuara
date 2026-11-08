import { afterEach, describe, expect, it, vi } from "vitest";
import { openModal } from "./useNativeDialog";

/** Un `<dialog>` conectado, que se cierra y se saca al terminar el test. */
const conectado = () => {
  const el = document.createElement("dialog");
  document.body.append(el);
  return el;
};

afterEach(() => {
  // Cerrar antes de sacar: un modal que se va del documento sin cerrarse deja la top layer y el
  // foco donde estaban, y el test siguiente arranca en un estado que nadie pidió.
  for (const el of document.querySelectorAll("dialog")) {
    if (el.open) el.close();
    el.remove();
  }
});

describe("openModal", () => {
  it("abre un diálogo que está en el documento", () => {
    const el = conectado();
    openModal(el);
    expect(el.open).toBe(true);
  });

  it("si ya estaba abierto, no vuelve a llamar a `showModal`", () => {
    // Importa que no se vuelva a llamar, no sólo que no tire: `showModal()` sobre un diálogo ya
    // abierto tira en el navegador, y además reabrirlo lo mandaría al tope de la top layer, que es
    // justo lo que `modalStack` se encarga de ordenar.
    const el = conectado();
    openModal(el);
    const espia = vi.spyOn(el, "showModal");
    openModal(el);
    expect(espia).not.toHaveBeenCalled();
    expect(el.open).toBe(true);
  });

  it("NO tira con un diálogo que no está en el documento", () => {
    // `showModal()` sobre un nodo desconectado tira `InvalidStateError` en el navegador, y acá
    // pasaba: el efecto de montaje llamaba a `openModal` sin mirar si el nodo seguía conectado.
    // Visto en un consumidor con dos cargando seguidos, cada uno con su raíz: el segundo corría su
    // efecto cuando su nodo ya no estaba, y la pantalla quedaba EN BLANCO.
    //
    // Que no tire no es "tragarse el error": un diálogo desconectado no tiene nada que mostrar.
    const el = document.createElement("dialog");
    expect(el.isConnected).toBe(false);
    expect(() => openModal(el)).not.toThrow();
  });

  it("y tampoco lo deja marcado como abierto, que sería mentir", () => {
    // Si quedara `open`, el cleanup intentaría cerrarlo y el próximo `openModal` saldría por el
    // early return sin abrir nada: el diálogo se perdería sin ningún error.
    const el = document.createElement("dialog");
    openModal(el);
    expect(el.open).toBe(false);
  });
});
