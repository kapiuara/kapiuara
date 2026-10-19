import { describe, expect, it } from "vitest";
import { nextRadioIndex } from "./segmentedLogic";

describe("nextRadioIndex", () => {
  it("flechas derecha/abajo avanzan con vuelta", () => {
    expect(nextRadioIndex(3, 0, "ArrowRight")).toBe(1);
    expect(nextRadioIndex(3, 2, "ArrowDown")).toBe(0);
  });
  it("flechas izquierda/arriba retroceden con vuelta", () => {
    expect(nextRadioIndex(3, 1, "ArrowLeft")).toBe(0);
    expect(nextRadioIndex(3, 0, "ArrowUp")).toBe(2);
  });
  it("Home/End van a los extremos", () => {
    expect(nextRadioIndex(3, 1, "Home")).toBe(0);
    expect(nextRadioIndex(3, 1, "End")).toBe(2);
  });
  it("sin valor marcado (-1) las flechas arrancan por los extremos", () => {
    expect(nextRadioIndex(3, -1, "ArrowRight")).toBe(0);
    expect(nextRadioIndex(3, -1, "ArrowLeft")).toBe(2);
  });
  it("otras teclas o lista vacía devuelven undefined", () => {
    expect(nextRadioIndex(3, 0, "a")).toBeUndefined();
    expect(nextRadioIndex(0, 0, "ArrowRight")).toBeUndefined();
  });
});
