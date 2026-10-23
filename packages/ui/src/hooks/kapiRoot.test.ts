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
});
