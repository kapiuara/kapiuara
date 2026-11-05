import { describe, expect, it, vi } from "vitest";
import { moveNode, raisePopover } from "./toastLayer";

describe("toastLayer", () => {
  it("moveNode usa moveBefore cuando existe y conserva el nodo", () => {
    const a = document.body.appendChild(document.createElement("div"));
    const b = document.body.appendChild(document.createElement("div"));
    const node = a.appendChild(document.createElement("div"));
    const moveBefore = vi.fn((n: Node) => b.appendChild(n));
    Object.assign(b, { moveBefore });
    moveNode(node, b);
    expect(moveBefore).toHaveBeenCalledWith(node, null);
    expect(node.parentNode).toBe(b);
    // Ya está ahí: no se mueve otra vez.
    moveNode(node, b);
    expect(moveBefore).toHaveBeenCalledTimes(1);
    a.remove();
    b.remove();
  });

  it("moveNode sin moveBefore re-inserta con appendChild", () => {
    const a = document.body.appendChild(document.createElement("div"));
    const node = document.createElement("div");
    moveNode(node, a);
    expect(node.parentNode).toBe(a);
    a.remove();
  });

  it("raisePopover sin soporte de popover no hace nada ni lanza", () => {
    const el = document.body.appendChild(document.createElement("div"));
    expect(() => raisePopover(el)).not.toThrow();
    el.remove();
  });

  it("raisePopover oculta y vuelve a mostrar si ya estaba abierto; si no, solo muestra", () => {
    const el = document.body.appendChild(document.createElement("div"));
    let open = false;
    const calls: string[] = [];
    Object.assign(el, {
      showPopover: () => {
        calls.push("show");
        open = true;
      },
      hidePopover: () => {
        calls.push("hide");
        open = false;
      },
      matches: (sel: string) => sel === ":popover-open" && open
    });
    raisePopover(el);
    expect(calls).toEqual(["show"]);
    raisePopover(el);
    expect(calls).toEqual(["show", "hide", "show"]);
    el.remove();
  });
});
