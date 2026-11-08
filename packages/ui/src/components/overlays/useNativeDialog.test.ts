import { describe, expect, it } from "vitest";
import { openModal } from "./useNativeDialog";

const dialogo = () => document.createElement("dialog");

describe("openModal", () => {
  it("abre un diálogo que está en el documento", () => {
    const el = dialogo();
    document.body.append(el);
    openModal(el);
    expect(el.open).toBe(true);
    el.remove();
  });

  it("no hace nada si ya estaba abierto", () => {
    const el = dialogo();
    document.body.append(el);
    openModal(el);
    expect(() => openModal(el)).not.toThrow();
    el.remove();
  });

  it("NO tira con un diálogo que no está en el documento", () => {
    // `showModal()` sobre un nodo desconectado tira `InvalidStateError` en el navegador, y acá
    // pasaba: el efecto de montaje llamaba a `openModal` sin mirar si el nodo seguía conectado.
    // Visto en un consumidor con dos cargando seguidos, cada uno con su raíz: el segundo corría su
    // efecto cuando su nodo ya no estaba, y la pantalla quedaba EN BLANCO.
    //
    // Que no tire no es "tragarse el error": un diálogo desconectado no tiene nada que mostrar.
    const el = dialogo();
    expect(el.isConnected).toBe(false);
    expect(() => openModal(el)).not.toThrow();
  });

  it("y tampoco lo deja marcado como abierto, que sería mentir", () => {
    // Si quedara `open`, el cleanup intentaría cerrarlo y el próximo `openModal` saldría por el
    // early return sin abrir nada: el diálogo se perdería sin ningún error.
    const el = dialogo();
    openModal(el);
    expect(el.open).toBe(false);
  });
});
