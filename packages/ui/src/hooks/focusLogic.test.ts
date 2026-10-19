import { describe, expect, it } from "vitest";
import { focusableWithin, nextTrapIndex, trapTabKey } from "./focusLogic";

describe("nextTrapIndex", () => {
  it("Tab avanza y vuelve al primero", () => {
    expect(nextTrapIndex(3, 0, false)).toBe(1);
    expect(nextTrapIndex(3, 2, false)).toBe(0);
  });
  it("Shift+Tab retrocede y vuelve al último", () => {
    expect(nextTrapIndex(3, 1, true)).toBe(0);
    expect(nextTrapIndex(3, 0, true)).toBe(2);
  });
  it("desde afuera (-1): Tab al primero, Shift+Tab al último", () => {
    expect(nextTrapIndex(3, -1, false)).toBe(0);
    expect(nextTrapIndex(3, -1, true)).toBe(2);
  });
  it("sin enfocables devuelve -1", () => {
    expect(nextTrapIndex(0, -1, false)).toBe(-1);
  });
});

describe("focusableWithin / trapTabKey", () => {
  const mount = (html: string) => {
    const el = document.createElement("div");
    el.tabIndex = -1;
    el.innerHTML = html;
    document.body.appendChild(el);
    return el;
  };

  it("ignora deshabilitados, tabindex -1 y subárboles inert", () => {
    const el = mount(
      `<button>a</button><button disabled>b</button><span tabindex="-1">c</span><div inert><button>d</button></div><a href="#">e</a>`
    );
    expect(focusableWithin(el).map((n) => n.textContent)).toEqual(["a", "e"]);
    el.remove();
  });

  it("Tab desde el último vuelve al primero; sin enfocables queda en el contenedor", () => {
    const el = mount(`<button>a</button><button>b</button>`);
    const [a, b] = Array.from(el.querySelectorAll("button"));
    b!.focus();
    const ev = { key: "Tab", shiftKey: false, preventDefault: () => {} };
    expect(trapTabKey(ev, el)).toBe(true);
    expect(document.activeElement).toBe(a);
    el.remove();

    const empty = mount("<p>nada</p>");
    trapTabKey(ev, empty);
    expect(document.activeElement).toBe(empty);
    expect(trapTabKey({ ...ev, key: "a" }, empty)).toBe(false);
    empty.remove();
  });
});
