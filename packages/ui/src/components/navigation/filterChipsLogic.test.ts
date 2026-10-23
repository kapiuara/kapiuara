import { describe, expect, it } from "vitest";
import { activeChipIndex, chipAriaLabel, filterChipClasses, nextChipIndex } from "./filterChipsLogic";

describe("filterChipClasses", () => {
  it("usa neutral por defecto y marca el activo", () => {
    expect(filterChipClasses({}, false)).toBe("kapiuara-filterchip kapiuara-filterchip--neutral");
    expect(filterChipClasses({}, true)).toBe("kapiuara-filterchip kapiuara-filterchip--neutral is-on");
  });
  it("agrega tono y tamaño sm", () => {
    expect(filterChipClasses({ tone: "danger" }, false, "sm")).toBe(
      "kapiuara-filterchip kapiuara-filterchip--danger kapiuara-filterchip--sm"
    );
  });
});

describe("activeChipIndex", () => {
  const items = [{ id: "a" }, { id: "b" }];
  it("encuentra el índice", () => expect(activeChipIndex(items, "b")).toBe(1));
  it("cae a 0 si no existe", () => expect(activeChipIndex(items, "zzz")).toBe(0));
});

describe("nextChipIndex", () => {
  it("avanza y retrocede circularmente", () => {
    expect(nextChipIndex(2, 3, "ArrowRight")).toBe(0);
    expect(nextChipIndex(0, 3, "ArrowLeft")).toBe(2);
    expect(nextChipIndex(0, 3, "ArrowRight")).toBe(1);
  });
  it("Home y End", () => {
    expect(nextChipIndex(1, 4, "Home")).toBe(0);
    expect(nextChipIndex(1, 4, "End")).toBe(3);
  });
  it("ignora otras teclas y listas vacías", () => {
    expect(nextChipIndex(0, 3, "a")).toBeNull();
    expect(nextChipIndex(0, 0, "ArrowRight")).toBeNull();
  });
});

describe("chipAriaLabel", () => {
  it("incluye el contador si existe", () => {
    expect(chipAriaLabel({ id: "x", label: "Aprobados", count: 7 })).toBe("Aprobados, 7");
    expect(chipAriaLabel({ id: "x", label: "Todos" })).toBe("Todos");
    expect(chipAriaLabel({ id: "x", label: "Ausentes", count: 0 })).toBe("Ausentes, 0");
  });
});
