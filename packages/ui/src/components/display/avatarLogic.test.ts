import { describe, expect, it } from "vitest";
import { colorIndexFrom, initialsFrom } from "./avatarLogic";

describe("initialsFrom", () => {
  it("dos palabras: dos iniciales en mayúscula", () => {
    expect(initialsFrom("ana pérez")).toBe("AP");
  });
  it("una palabra: una inicial", () => {
    expect(initialsFrom("Ana")).toBe("A");
  });
  it("más de dos palabras: sólo las dos primeras", () => {
    expect(initialsFrom("Juan Carlos Pérez Gómez")).toBe("JC");
  });
  it("vacío o sólo espacios: ''", () => {
    expect(initialsFrom("")).toBe("");
    expect(initialsFrom("   ")).toBe("");
  });
  it("ignora espacios repetidos y de los bordes", () => {
    expect(initialsFrom("  maría   lópez ")).toBe("ML");
  });
});

describe("colorIndexFrom", () => {
  it("es determinístico", () => {
    expect(colorIndexFrom("Ana Pérez", 6)).toBe(colorIndexFrom("Ana Pérez", 6));
  });
  it("siempre cae en 0..n-1", () => {
    for (const k of ["", "a", "Ana Pérez", "Bruno Díaz", "x".repeat(200)]) {
      const i = colorIndexFrom(k, 6);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(i).toBeLessThan(6);
    }
  });
  it("reparte claves distintas en más de un índice", () => {
    const set = new Set(["Ana", "Bruno", "Carla", "Diego", "Eva", "Fede"].map((k) => colorIndexFrom(k, 6)));
    expect(set.size).toBeGreaterThan(1);
  });
  it("n <= 0 devuelve 0", () => {
    expect(colorIndexFrom("Ana", 0)).toBe(0);
  });
});
