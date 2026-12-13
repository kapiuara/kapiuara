import { describe, expect, it, vi } from "vitest";
import {
  ROW_DRAG_THRESHOLD,
  ROW_INTERACTIVE_SELECTOR,
  isRowActivationKey,
  mergeRowProps,
  pointerMoved,
  rowLinkKey,
  shouldFireRowClick,
  shouldInterceptRowLink,
  type RowClickSelection
} from "./rowClickLogic";

/* Dobles mínimos (sin DOM): un "nodo" sabe qué selector lo contiene y la fila sabe qué nodos son suyos. */
type FakeNode = { name: string; closest: (selector: string) => FakeNode | null };
const cell: FakeNode = { name: "cell", closest: () => null };
const button: FakeNode = { name: "button", closest: (s) => (s === ROW_INTERACTIVE_SELECTOR ? button : null) };
const outsideLabel: FakeNode = { name: "outside", closest: () => null };
const insideOutsideInteractive: FakeNode = {
  name: "inner",
  closest: (s) => (s === ROW_INTERACTIVE_SELECTOR ? outsideLabel : null)
};
const row = { contains: (n: unknown) => n === cell || n === button || n === insideOutsideInteractive };

const noSelection: RowClickSelection = {
  isCollapsed: true,
  anchorNode: null,
  focusNode: null,
  toString: () => ""
};
const selectionIn = (node: unknown, text = "Carla"): RowClickSelection => ({
  isCollapsed: false,
  anchorNode: node as Node,
  focusNode: node as Node,
  toString: () => text
});

describe("shouldFireRowClick", () => {
  it("dispara con un clic en una celda sin nada interactivo", () => {
    expect(shouldFireRowClick(cell, row, noSelection)).toBe(true);
    expect(shouldFireRowClick(cell, row, null)).toBe(true);
  });

  it("no dispara si el clic cae en un elemento interactivo de la fila", () => {
    expect(shouldFireRowClick(button, row, noSelection)).toBe(false);
  });

  it("un interactivo que envuelve a la tabla (fuera de la fila) no bloquea", () => {
    expect(shouldFireRowClick(insideOutsideInteractive, row, noSelection)).toBe(true);
  });

  it("no dispara mientras hay texto seleccionado dentro de la fila", () => {
    expect(shouldFireRowClick(cell, row, selectionIn(cell))).toBe(false);
  });

  it("una selección fuera de la fila o en blanco no bloquea", () => {
    expect(shouldFireRowClick(cell, row, selectionIn(outsideLabel))).toBe(true);
    expect(shouldFireRowClick(cell, row, selectionIn(cell, "  "))).toBe(true);
  });

  it("un destino sin `closest` (nodo de texto) cuenta como no interactivo", () => {
    expect(shouldFireRowClick({}, row, noSelection)).toBe(true);
    expect(shouldFireRowClick(null, row, noSelection)).toBe(false);
  });

  it("el selector cubre los controles de la fila", () => {
    for (const part of [
      "button",
      "a",
      "input",
      "select",
      "textarea",
      "label",
      "[role=checkbox]",
      "[role=button]",
      "[role=menuitem]",
      "[role=switch]",
      "[contenteditable]"
    ]) {
      expect(ROW_INTERACTIVE_SELECTOR).toContain(part);
    }
  });
});

describe("isRowActivationKey", () => {
  const self = {};
  it("Enter sobre la fila misma la activa", () => {
    expect(isRowActivationKey({ key: "Enter", target: self, currentTarget: self })).toBe(true);
  });
  it("Enter dentro de un control de la fila, otra tecla o en composición no", () => {
    expect(isRowActivationKey({ key: "Enter", target: {}, currentTarget: self })).toBe(false);
    expect(isRowActivationKey({ key: " ", target: self, currentTarget: self })).toBe(false);
    expect(isRowActivationKey({ key: "Enter", target: self, currentTarget: self, isComposing: true })).toBe(
      false
    );
  });
});

describe("mergeRowProps", () => {
  it("une clases (propias primero), mezcla estilos (el alto propio gana) y conserva data-*", () => {
    const merged = mergeRowProps(
      { className: "mia", style: { color: "red", height: 10 }, "data-state": "late", title: "Fila" },
      { className: "is-selected", style: { height: 46 } }
    );
    expect(merged.className).toBe("is-selected mia");
    expect(merged.style).toEqual({ color: "red", height: 46 });
    expect(merged["data-state"]).toBe("late");
    expect(merged.title).toBe("Fila");
  });

  it("sin nada propio ni del consumidor no agrega clase ni estilo vacíos", () => {
    const merged = mergeRowProps(undefined, { className: "", style: undefined });
    expect(merged.className).toBeUndefined();
    expect(merged.style).toBeUndefined();
  });

  it("encadena handlers: primero el del consumidor; si hace preventDefault se saltea el propio", () => {
    const calls: string[] = [];
    const own = vi.fn(() => calls.push("own"));
    const merged = mergeRowProps(
      {
        onClick: (e) => {
          calls.push("consumer");
          if ((e as unknown as { stop?: boolean }).stop) e.preventDefault();
        }
      },
      { onClick: own }
    );
    const event = (stop: boolean) => {
      let prevented = false;
      return {
        stop,
        preventDefault: () => {
          prevented = true;
        },
        get defaultPrevented() {
          return prevented;
        }
      } as never;
    };
    merged.onClick?.(event(false));
    expect(calls).toEqual(["consumer", "own"]);
    merged.onClick?.(event(true));
    expect(calls).toEqual(["consumer", "own", "consumer"]);
    expect(own).toHaveBeenCalledTimes(1);
  });

  it("el tabIndex propio no lo pisa el consumidor; sin propio, pasa el del consumidor", () => {
    expect(mergeRowProps({ tabIndex: -1 }, { tabIndex: 0 }).tabIndex).toBe(0);
    expect(mergeRowProps({ tabIndex: -1 }, {}).tabIndex).toBe(-1);
  });
});

describe("shouldFireRowClick (2.21.0)", () => {
  it("un clic que llega por un portal (menú ⋯ de la fila) no abre la fila", () => {
    // El nodo no está en la fila del DOM: React lo hizo burbujear desde el menú portaleado.
    const portaled: FakeNode = { name: "menuitem", closest: () => null };
    expect(shouldFireRowClick(portaled, row, noSelection)).toBe(false);
  });

  it("un clic que cierra un arrastre (selección de texto) no abre la fila", () => {
    expect(shouldFireRowClick(cell, row, noSelection, true)).toBe(false);
    expect(shouldFireRowClick(cell, row, noSelection, false)).toBe(true);
  });
});

describe("pointerMoved", () => {
  it("sin punto de partida no hubo arrastre", () => {
    expect(pointerMoved(undefined, { x: 40, y: 40 })).toBe(false);
  });
  it("un temblor de pocos px es un clic", () => {
    expect(pointerMoved({ x: 10, y: 10 }, { x: 13, y: 12 })).toBe(false);
    expect(pointerMoved({ x: 10, y: 10 }, { x: 10 + ROW_DRAG_THRESHOLD, y: 10 })).toBe(false);
  });
  it("más que el umbral en cualquier eje es arrastre", () => {
    expect(pointerMoved({ x: 10, y: 10 }, { x: 30, y: 10 })).toBe(true);
    expect(pointerMoved({ x: 10, y: 10 }, { x: 10, y: 4 })).toBe(true);
  });
});

describe("shouldInterceptRowLink", () => {
  const plain = { button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };
  it("un clic izquierdo sin modificadores va al handler de la app", () => {
    expect(shouldInterceptRowLink(plain, true)).toBe(true);
  });
  it("sin handler el enlace navega solo", () => {
    expect(shouldInterceptRowLink(plain, false)).toBe(false);
  });
  it("Ctrl, Cmd, Shift, Alt o el botón del medio quedan para el navegador (pestaña nueva)", () => {
    for (const mod of ["ctrlKey", "metaKey", "shiftKey", "altKey"] as const)
      expect(shouldInterceptRowLink({ ...plain, [mod]: true }, true)).toBe(false);
    expect(shouldInterceptRowLink({ ...plain, button: 1 }, true)).toBe(false);
  });
  it("si alguien ya hizo preventDefault no se intercepta", () => {
    expect(shouldInterceptRowLink({ ...plain, defaultPrevented: true }, true)).toBe(false);
  });
});

describe("rowLinkKey", () => {
  const cols = [{ key: "name" }, { key: "city" }];
  it("por defecto el enlace va en la primera columna", () => {
    expect(rowLinkKey(cols, undefined)).toBe("name");
  });
  it("`linkColumn` elige otra columna visible", () => {
    expect(rowLinkKey(cols, "city")).toBe("city");
  });
  it("una `linkColumn` oculta o inexistente vuelve a la primera", () => {
    expect(rowLinkKey(cols, "email")).toBe("name");
    expect(rowLinkKey([], undefined)).toBeUndefined();
  });
});

describe("mergeRowProps onMouseDown", () => {
  it("encadena el onMouseDown del consumidor con el propio", () => {
    const calls: string[] = [];
    const merged = mergeRowProps(
      { onMouseDown: () => calls.push("consumer") },
      { onMouseDown: () => calls.push("own") }
    );
    (merged.onMouseDown as (e: unknown) => void)({ defaultPrevented: false });
    expect(calls).toEqual(["consumer", "own"]);
  });
});
