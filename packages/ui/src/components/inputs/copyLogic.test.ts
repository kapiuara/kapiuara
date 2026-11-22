import { describe, expect, it, vi } from "vitest";
import { copyText } from "./copyLogic";

/*
 * EL PORTAPAPELES SALE DEL DOCUMENTO DUEÑO, NO DEL GLOBAL.
 *
 * `copyText` acepta un elemento para resolver la ventana desde la que se copia: dentro de un iframe
 * o de un shadow DOM, el `navigator` global NO es el del documento donde vive el botón. Hasta acá
 * eso no lo probaba nadie —se usaba de refilón desde `KapiCopyButton`, que en jsdom corre en la
 * única ventana que hay—, así que una mutación que borrara el argumento no ponía nada en rojo.
 */
/** Un elemento de mentira cuya ventana dueña es la que se pasa. */
const enVentana = (clipboard: unknown) =>
  ({ ownerDocument: { defaultView: { navigator: { clipboard } } } }) as unknown as Element;

describe("copyText", () => {
  it("escribe en el portapapeles de la ventana del elemento, no en el global", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const global = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(globalThis.window.navigator, "clipboard", {
      value: { writeText: global },
      configurable: true
    });

    expect(await copyText("hola", enVentana({ writeText }))).toBe(true);
    expect(writeText).toHaveBeenCalledWith("hola");
    expect(global).not.toHaveBeenCalled();
  });

  it("sin elemento, cae al global", async () => {
    const global = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(globalThis.window.navigator, "clipboard", {
      value: { writeText: global },
      configurable: true
    });
    expect(await copyText("hola")).toBe(true);
    expect(global).toHaveBeenCalledWith("hola");
  });

  it("devuelve false si esa ventana no tiene portapapeles", async () => {
    expect(await copyText("hola", enVentana(undefined))).toBe(false);
  });

  it("devuelve false si el portapapeles rechaza, y no propaga", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denegado"));
    await expect(copyText("hola", enVentana({ writeText }))).resolves.toBe(false);
  });

  it("devuelve false si el elemento no tiene ventana dueña (nodo suelto)", async () => {
    const suelto = { ownerDocument: { defaultView: null } } as unknown as Element;
    expect(await copyText("hola", suelto)).toBe(false);
  });
});
