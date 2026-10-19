import { describe, expect, it } from "vitest";
import { inputGroupAddonClasses, inputGroupClasses, resolveGroupSize } from "./inputGroupLogic";

describe("inputGroupClasses", () => {
  it("base md sin modificadores", () => {
    expect(inputGroupClasses()).toBe("capy-inputgroup");
    expect(inputGroupClasses({ size: "md" })).toBe("capy-inputgroup");
  });
  it("combina tamaño, estado y clase extra", () => {
    expect(inputGroupClasses({ size: "sm", status: "err", className: "x" })).toBe(
      "capy-inputgroup capy-inputgroup--sm capy-inputgroup--err x"
    );
    expect(inputGroupClasses({ size: "lg", status: "ok" })).toBe(
      "capy-inputgroup capy-inputgroup--lg capy-inputgroup--ok"
    );
  });
});

describe("inputGroupAddonClasses", () => {
  it("base y clase extra", () => {
    expect(inputGroupAddonClasses()).toBe("capy-inputgroup__addon");
    expect(inputGroupAddonClasses("w")).toBe("capy-inputgroup__addon w");
  });
});

describe("resolveGroupSize", () => {
  it("el tamaño propio gana", () => {
    expect(resolveGroupSize("lg", "sm")).toBe("lg");
  });
  it("sin tamaño propio toma el del grupo", () => {
    expect(resolveGroupSize(undefined, "sm")).toBe("sm");
  });
  it("fuera de un grupo queda sin definir (cada control usa su default)", () => {
    expect(resolveGroupSize(undefined, undefined)).toBeUndefined();
  });
});
