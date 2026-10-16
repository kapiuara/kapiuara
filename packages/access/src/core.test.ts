import { describe, expect, it } from "vitest";
import { makeChecks } from "./core";

describe("makeChecks", () => {
  it("can: coincidencia exacta", () => {
    const { can } = makeChecks({ permissions: ["matricula:read"] });
    expect(can("matricula:read")).toBe(true);
    expect(can("matricula:write")).toBe(false);
  });

  it("comodín reportes:* habilita reportes:admin pero no matricula:write", () => {
    const { can } = makeChecks({ permissions: ["reportes:*"] });
    expect(can("reportes:admin")).toBe(true);
    expect(can("matricula:write")).toBe(false);
  });

  it("canAny: alcanza con uno", () => {
    const { canAny } = makeChecks({ permissions: ["a:x"] });
    expect(canAny(["a:x", "b:y"])).toBe(true);
    expect(canAny(["b:y", "c:z"])).toBe(false);
  });

  it("canAll: exige todos", () => {
    const { canAll } = makeChecks({ permissions: ["a:x", "b:y"] });
    expect(canAll(["a:x", "b:y"])).toBe(true);
    expect(canAll(["a:x", "c:z"])).toBe(false);
  });

  it("hasRole", () => {
    const { hasRole } = makeChecks({ permissions: [], roles: ["admin"] });
    expect(hasRole("admin")).toBe(true);
    expect(hasRole("user")).toBe(false);
  });

  it("acepta array y Set como entrada", () => {
    const fromArray = makeChecks({ permissions: ["a:x"], roles: ["r"] });
    const fromSet = makeChecks({ permissions: new Set(["a:x"]), roles: new Set(["r"]) });
    for (const c of [fromArray, fromSet]) {
      expect(c.can("a:x")).toBe(true);
      expect(c.hasRole("r")).toBe(true);
    }
  });
});
