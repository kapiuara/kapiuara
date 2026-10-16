import { describe, expect, it } from "vitest";
import { unsavedCountLabel } from "./unsavedBarLogic";

describe("unsavedCountLabel", () => {
  it("singular y plural", () => {
    expect(unsavedCountLabel(1)).toBe("1 cambio sin guardar");
    expect(unsavedCountLabel(3)).toBe("3 cambios sin guardar");
    expect(unsavedCountLabel(0)).toBe("0 cambios sin guardar");
  });
  it("sin conteo válido usa la etiqueta genérica", () => {
    expect(unsavedCountLabel()).toBe("Cambios sin guardar");
    expect(unsavedCountLabel(Number.NaN)).toBe("Cambios sin guardar");
  });
  it("normaliza negativos y decimales", () => {
    expect(unsavedCountLabel(-2)).toBe("0 cambios sin guardar");
    expect(unsavedCountLabel(2.7)).toBe("2 cambios sin guardar");
  });
});
