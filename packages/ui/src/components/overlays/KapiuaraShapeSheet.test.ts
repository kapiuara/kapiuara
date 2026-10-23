import { describe, expect, it } from "vitest";
import { isDismissKey, isOutsideTarget } from "./KapiuaraShapeSheet";

describe("isDismissKey", () => {
  it("sólo Escape cierra", () => {
    expect(isDismissKey("Escape")).toBe(true);
    expect(isDismissKey("Enter")).toBe(false);
  });
});

describe("isOutsideTarget", () => {
  const root = document.createElement("div");
  const inside = document.createElement("button");
  root.appendChild(inside);
  const outside = document.createElement("div");
  it("false dentro del panel (incluido el propio root)", () => {
    expect(isOutsideTarget(root, inside)).toBe(false);
    expect(isOutsideTarget(root, root)).toBe(false);
  });
  it("true fuera del panel", () => {
    expect(isOutsideTarget(root, outside)).toBe(true);
  });
  it("false sin root o sin target", () => {
    expect(isOutsideTarget(null, outside)).toBe(false);
    expect(isOutsideTarget(root, null)).toBe(false);
  });
});
