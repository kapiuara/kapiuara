import { describe, expect, it } from "vitest";
import { resolveKapiRoot } from "./kapiRoot";

describe("resolveKapiRoot", () => {
  it("devuelve el ancestro .kapi del elemento", () => {
    const root = document.createElement("div");
    root.className = "kapi";
    const child = document.createElement("span");
    root.appendChild(child);
    document.body.appendChild(root);
    expect(resolveKapiRoot(child)).toBe(root);
    root.remove();
  });
  it("cae a body si no hay .kapi", () => {
    expect(resolveKapiRoot(document.createElement("div"))).toBe(document.body);
    expect(resolveKapiRoot(null)).toBe(document.body);
  });

  // La razón de ser del helper: un `<dialog>` abierto está en la top layer, así que un menú
  // portaleado al `.kapi` hermano quedaría pintado debajo y sin poder clickearse.
  it("prefiere el dialog abierto por encima del ancestro .kapi", () => {
    const root = document.createElement("div");
    root.className = "kapi";
    const dialog = document.createElement("dialog");
    dialog.setAttribute("open", "");
    const child = document.createElement("span");
    dialog.appendChild(child);
    root.appendChild(dialog);
    document.body.appendChild(root);
    expect(resolveKapiRoot(child)).toBe(dialog);
    root.remove();
  });

  it("ignora un dialog cerrado y vuelve al .kapi", () => {
    const root = document.createElement("div");
    root.className = "kapi";
    const dialog = document.createElement("dialog");
    const child = document.createElement("span");
    dialog.appendChild(child);
    root.appendChild(dialog);
    document.body.appendChild(root);
    expect(resolveKapiRoot(child)).toBe(root);
    root.remove();
  });
});
