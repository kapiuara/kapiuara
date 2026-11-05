import { afterEach, describe, expect, it } from "vitest";
import { activeElementOf, activeHTMLElementOf, docOf, eventWithin, rootNodeOf, winOf } from "./ownerDocument";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("ownerDocument", () => {
  it("sin nodo, los globales (comportamiento de un solo documento)", () => {
    expect(docOf()).toBe(document);
    expect(winOf()).toBe(window);
    expect(rootNodeOf()).toBe(document);
    const input = document.body.appendChild(document.createElement("input"));
    input.focus();
    expect(activeElementOf()).toBe(input);
  });

  it("documento y ventana de un nodo dentro de un iframe", () => {
    const iframe = document.body.appendChild(document.createElement("iframe"));
    const doc = iframe.contentDocument!;
    const el = doc.body.appendChild(doc.createElement("button"));
    expect(docOf(el)).toBe(doc);
    expect(docOf(doc)).toBe(doc);
    expect(winOf(el)).toBe(iframe.contentWindow);
    el.focus();
    expect(activeElementOf(el)).toBe(el);
    expect(activeHTMLElementOf(el)).toBe(el);
  });

  it("activeElementOf atraviesa los shadow roots abiertos", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const shadow = host.attachShadow({ mode: "open" });
    const input = shadow.appendChild(document.createElement("input"));
    input.focus();
    expect(document.activeElement).toBe(host);
    expect(activeElementOf(input)).toBe(input);
    expect(activeElementOf()).toBe(input);
    expect(rootNodeOf(input)).toBe(shadow);
  });

  it("eventWithin usa el camino compuesto: desde document el target es el host", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const shadow = host.attachShadow({ mode: "open" });
    const zone = shadow.appendChild(document.createElement("div"));
    const child = zone.appendChild(document.createElement("span"));
    const other = shadow.appendChild(document.createElement("span"));
    const seen: boolean[] = [];
    const listener = (e: Event) => {
      expect(e.target).toBe(host);
      seen.push(eventWithin(e, zone));
    };
    document.addEventListener("pointerdown", listener, true);
    child.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
    other.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
    document.removeEventListener("pointerdown", listener, true);
    expect(seen).toEqual([true, false]);
    expect(eventWithin(new Event("x"), null)).toBe(false);
  });
});
