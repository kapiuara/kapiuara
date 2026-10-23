import { describe, expect, it } from "vitest";
import { resolveKapiuaraRoot } from "./kapiuaraRoot";

describe("resolveKapiuaraRoot", () => {
  it("devuelve el ancestro .kapiuara del elemento", () => {
    const root = document.createElement("div");
    root.className = "kapiuara";
    const child = document.createElement("span");
    root.appendChild(child);
    document.body.appendChild(root);
    expect(resolveKapiuaraRoot(child)).toBe(root);
    root.remove();
  });
  it("cae a body si no hay .kapiuara", () => {
    expect(resolveKapiuaraRoot(document.createElement("div"))).toBe(document.body);
    expect(resolveKapiuaraRoot(null)).toBe(document.body);
  });
});
