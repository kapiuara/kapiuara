import { describe, expect, it } from "vitest";
import { compactMode } from "./appBarLogic";

describe("compactMode", () => {
  it("auto sigue al breakpoint del celular; true y false lo fuerzan", () => {
    expect(compactMode("auto")).toBe("auto");
    expect(compactMode(undefined)).toBe("auto");
    expect(compactMode(true)).toBe("always");
    expect(compactMode(false)).toBe("never");
  });
});
