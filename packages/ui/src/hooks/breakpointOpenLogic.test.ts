import { describe, expect, it } from "vitest";
import { openOnBreakpointCross } from "./breakpointOpenLogic";

describe("openOnBreakpointCross", () => {
  it("sin cruce de breakpoint no cambia nada", () => {
    expect(openOnBreakpointCross(false, false, true)).toBeNull();
    expect(openOnBreakpointCross(true, true, true)).toBeNull();
  });
  it("al entrar a móvil cierra el drawer", () => {
    expect(openOnBreakpointCross(false, true, true)).toBe(false);
    expect(openOnBreakpointCross(false, true, false)).toBe(false);
  });
  it("al salir de móvil restaura el último estado de desktop", () => {
    expect(openOnBreakpointCross(true, false, true)).toBe(true);
    expect(openOnBreakpointCross(true, false, false)).toBe(false);
  });
});
