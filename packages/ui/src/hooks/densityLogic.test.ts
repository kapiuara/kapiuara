import { describe, expect, it } from "vitest";
import { densityAttribute, isDensity } from "./densityLogic";

describe("densityAttribute", () => {
  it("no escribe nada para la densidad de base: la salida por defecto no cambia", () => {
    expect(densityAttribute(undefined)).toBeUndefined();
    expect(densityAttribute("default")).toBeUndefined();
  });

  it("escribe el nombre de las otras dos, que es el que lee el CSS de tokens.css", () => {
    expect(densityAttribute("compact")).toBe("compact");
    expect(densityAttribute("comfortable")).toBe("comfortable");
  });

  it("trata un valor desconocido como el de base (JS sin tipos): no inventa un atributo que el CSS no conoce", () => {
    expect(densityAttribute("dense" as never)).toBeUndefined();
  });
});

describe("isDensity", () => {
  it("reconoce las tres densidades y nada más", () => {
    for (const d of ["compact", "default", "comfortable"]) expect(isDensity(d)).toBe(true);
    for (const d of ["dense", "card", "", "Compact"]) expect(isDensity(d)).toBe(false);
  });
});
