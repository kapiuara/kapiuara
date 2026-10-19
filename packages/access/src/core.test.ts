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

  describe("comodines (caracterización)", () => {
    it("a:* habilita a:b y a:b:c", () => {
      const { can } = makeChecks({ permissions: ["a:*"] });
      expect(can("a:b")).toBe(true);
      expect(can("a:b:c")).toBe(true);
    });

    it("a:* no habilita el segmento pelado a", () => {
      const { can } = makeChecks({ permissions: ["a:*"] });
      expect(can("a")).toBe(false);
    });

    it("a:* no habilita otros prefijos", () => {
      const { can } = makeChecks({ permissions: ["a:*"] });
      expect(can("b:a")).toBe(false);
      expect(can("ab:c")).toBe(false);
      expect(can("x:a:b")).toBe(false);
    });
  });

  describe("comodines multinivel", () => {
    it("a:b:* habilita a:b:c y a:b:c:d", () => {
      const { can } = makeChecks({ permissions: ["a:b:*"] });
      expect(can("a:b:c")).toBe(true);
      expect(can("a:b:c:d")).toBe(true);
    });

    it("a:b:* no habilita a:x, a:b ni a", () => {
      const { can } = makeChecks({ permissions: ["a:b:*"] });
      expect(can("a:x")).toBe(false);
      expect(can("a:b")).toBe(false);
      expect(can("a")).toBe(false);
      expect(can("a:bc:d")).toBe(false);
    });

    it('"*" pelado no concede nada (no hay grant-all)', () => {
      const { can } = makeChecks({ permissions: ["*"] });
      expect(can("a")).toBe(false);
      expect(can("a:b")).toBe(false);
      expect(can("a:b:c")).toBe(false);
      expect(can("*")).toBe(true); // solo la coincidencia exacta del string opaco
    });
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
