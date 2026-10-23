import { describe, expect, it } from "vitest";
import { PANEL_GROUP_COUNT_MAX, formatCount, panelGroupClasses, resolveOpen } from "./panelGroupLogic";

describe("resolveOpen", () => {
  it("el controlado gana sobre el interno", () => {
    expect(resolveOpen(true, false)).toBe(true);
    expect(resolveOpen(false, true)).toBe(false);
  });
  it("sin controlado usa el interno", () => {
    expect(resolveOpen(undefined, true)).toBe(true);
    expect(resolveOpen(undefined, false)).toBe(false);
  });
});

describe("panelGroupClasses", () => {
  it("cerrado: sólo la clase base", () => {
    expect(panelGroupClasses({ open: false })).toBe("kapiuara-panelgroup");
  });
  it("abierto agrega el modificador", () => {
    expect(panelGroupClasses({ open: true })).toBe("kapiuara-panelgroup kapiuara-panelgroup--open");
  });
  it("deshabilitado agrega el modificador", () => {
    expect(panelGroupClasses({ open: false, disabled: true })).toBe(
      "kapiuara-panelgroup kapiuara-panelgroup--disabled"
    );
  });
  it("combina estados y respeta className al final", () => {
    expect(panelGroupClasses({ open: true, disabled: true, className: "extra" })).toBe(
      "kapiuara-panelgroup kapiuara-panelgroup--open kapiuara-panelgroup--disabled extra"
    );
  });
  it("ignora className vacío o indefinido", () => {
    expect(panelGroupClasses({ open: false, className: "" })).toBe("kapiuara-panelgroup");
    expect(panelGroupClasses({ open: false, className: undefined })).toBe("kapiuara-panelgroup");
  });
});

describe("formatCount", () => {
  it("formatea números normales", () => {
    expect(formatCount(92)).toBe("92");
    expect(formatCount(1)).toBe("1");
  });
  it("muestra el cero", () => {
    expect(formatCount(0)).toBe("0");
  });
  it("devuelve null si no hay contador", () => {
    expect(formatCount(undefined)).toBeNull();
    expect(formatCount(null)).toBeNull();
    expect(formatCount(Number.NaN)).toBeNull();
  });
  it("topea en el máximo", () => {
    expect(formatCount(PANEL_GROUP_COUNT_MAX)).toBe("999");
    expect(formatCount(PANEL_GROUP_COUNT_MAX + 1)).toBe("999+");
    expect(formatCount(150, 99)).toBe("99+");
  });
  it("normaliza negativos y decimales", () => {
    expect(formatCount(-5)).toBe("0");
    expect(formatCount(7.9)).toBe("7");
  });
});
