import { describe, expect, it } from "vitest";
import { selectedCountLabel } from "./bulkBarLogic";

describe("selectedCountLabel", () => {
  it("singular y plural", () => {
    expect(selectedCountLabel(1)).toBe("1 seleccionada");
    expect(selectedCountLabel(2)).toBe("2 seleccionadas");
    expect(selectedCountLabel(5)).toBe("5 seleccionadas");
  });
  it("cero usa plural", () => {
    expect(selectedCountLabel(0)).toBe("0 seleccionadas");
  });
  it("normaliza valores inválidos", () => {
    expect(selectedCountLabel(-3)).toBe("0 seleccionadas");
    expect(selectedCountLabel(Number.NaN)).toBe("0 seleccionadas");
  });
});
