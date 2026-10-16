import { describe, expect, it } from "vitest";
import { resolveSuaveRoot } from "./suaveRoot";

describe("resolveSuaveRoot", () => {
  it("devuelve el ancestro .capy-suave del elemento", () => {
    const root = document.createElement("div");
    root.className = "capy-suave";
    const child = document.createElement("span");
    root.appendChild(child);
    document.body.appendChild(root);
    expect(resolveSuaveRoot(child)).toBe(root);
    root.remove();
  });
  it("cae a body si no hay .capy-suave", () => {
    expect(resolveSuaveRoot(document.createElement("div"))).toBe(document.body);
    expect(resolveSuaveRoot(null)).toBe(document.body);
  });
});
