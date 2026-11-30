import { describe, expect, it } from "vitest";
import {
  inputGroupAddonClasses,
  inputGroupClasses,
  resolveGroupSize,
  selectControlId
} from "./inputGroupLogic";

describe("inputGroupClasses", () => {
  it("base md sin modificadores", () => {
    expect(inputGroupClasses()).toBe("kapi-inputgroup kapi-inputgroup--md");
    expect(inputGroupClasses({ size: "md" })).toBe("kapi-inputgroup kapi-inputgroup--md");
  });
  it("combina tamaño, estado y clase extra", () => {
    expect(inputGroupClasses({ size: "sm", status: "err", className: "x" })).toBe(
      "kapi-inputgroup kapi-inputgroup--sm kapi-inputgroup--err x"
    );
    expect(inputGroupClasses({ size: "lg", status: "ok" })).toBe(
      "kapi-inputgroup kapi-inputgroup--lg kapi-inputgroup--ok"
    );
  });
});

describe("inputGroupAddonClasses", () => {
  it("base y clase extra", () => {
    expect(inputGroupAddonClasses()).toBe("kapi-inputgroup__addon");
    expect(inputGroupAddonClasses("w")).toBe("kapi-inputgroup__addon w");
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

describe("selectControlId", () => {
  it("usa el id explícito si lo hay", () => {
    expect(selectControlId({ id: "col", fieldControlId: "f1", autoId: "a1", inGroup: true })).toBe("col");
  });

  it("fuera de un grupo toma el id del KapiField", () => {
    expect(selectControlId({ fieldControlId: "f1", autoId: "a1", inGroup: false })).toBe("f1");
  });

  it("dentro de un grupo no reclama el id del KapiField (lo toma el input de texto)", () => {
    expect(selectControlId({ fieldControlId: "f1", autoId: "a1", inGroup: true })).toBe("a1");
  });

  it("sin KapiField usa su id automático", () => {
    expect(selectControlId({ autoId: "a1", inGroup: false })).toBe("a1");
  });
});
