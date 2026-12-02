import { describe, expect, it } from "vitest";
import { resolveAccountMenuPlacement } from "./accountMenuLogic";

const inRail = { closest: (sel: string) => (sel === ".kapi-rail" ? ({} as Element) : null) };
const outside = { closest: () => null };

describe("resolveAccountMenuPlacement", () => {
  it("sin disparador no hay ancla: siempre rail", () => {
    expect(resolveAccountMenuPlacement("auto", null)).toBe("rail");
    expect(resolveAccountMenuPlacement("trigger", null)).toBe("rail");
  });
  it("auto: anclado fuera del rail, fijo junto al rail adentro", () => {
    expect(resolveAccountMenuPlacement("auto", outside)).toBe("trigger");
    expect(resolveAccountMenuPlacement("auto", inRail)).toBe("rail");
  });
  it("los valores explícitos ganan sobre dónde esté el disparador", () => {
    expect(resolveAccountMenuPlacement("rail", outside)).toBe("rail");
    expect(resolveAccountMenuPlacement("trigger", inRail)).toBe("trigger");
  });
});
