import { describe, expect, it } from "vitest";
import {
  blurLeavesField,
  fieldErrorProps,
  hasFieldError,
  hasFieldErrors,
  touchField,
  visibleFieldError
} from "./fieldErrorsLogic";

describe("hasFieldError", () => {
  it("cuenta como error un texto o nodo; no cuenta null, undefined, false ni el texto vacío", () => {
    expect(hasFieldError("Elige el convenio")).toBe(true);
    expect(hasFieldError(true)).toBe(true);
    expect(hasFieldError(0)).toBe(true);
    for (const empty of [null, undefined, false, ""]) expect(hasFieldError(empty)).toBe(false);
  });
});

describe("hasFieldErrors", () => {
  it("es verdadero si algún campo tiene error, se haya tocado o no", () => {
    expect(hasFieldErrors({ a: undefined, b: false })).toBe(false);
    expect(hasFieldErrors({ a: undefined, b: "Falta" })).toBe(true);
  });
});

describe("visibleFieldError", () => {
  it("muestra el error solo si el campo se tocó o el formulario se intentó enviar", () => {
    expect(visibleFieldError("Falta", { touched: false, submitted: false })).toBeUndefined();
    expect(visibleFieldError("Falta", { touched: true, submitted: false })).toBe("Falta");
    expect(visibleFieldError("Falta", { touched: false, submitted: true })).toBe("Falta");
    expect(visibleFieldError(false, { touched: true, submitted: true })).toBeUndefined();
  });
});

describe("touchField", () => {
  it("marca el campo y devuelve el mismo objeto si ya estaba tocado (sin re-render)", () => {
    const once = touchField<"a" | "b">({}, "a");
    expect(once).toEqual({ a: true });
    expect(touchField(once, "a")).toBe(once);
    expect(touchField(once, "b")).toEqual({ a: true, b: true });
  });
});

describe("fieldErrorProps", () => {
  it("con error visible: invalid y el error en help; si no, la ayuda propia y invalid false", () => {
    expect(fieldErrorProps("Falta", "Ayuda")).toEqual({ invalid: true, help: "Falta" });
    expect(fieldErrorProps(undefined, "Ayuda")).toEqual({ invalid: false, help: "Ayuda" });
    expect(fieldErrorProps(undefined, undefined)).toEqual({ invalid: false, help: undefined });
  });

  it("un error sin texto (`true`) marca inválido y deja la ayuda propia", () => {
    expect(fieldErrorProps(true, "Ayuda")).toEqual({ invalid: true, help: "Ayuda" });
  });
});

describe("blurLeavesField", () => {
  it("salir del campo cuenta; moverse a otra parte del mismo campo no", () => {
    // Nodos mínimos: el proyecto de lógica corre sin DOM.
    const node = (children: object[] = []) => ({
      nodeType: 1,
      contains: (other: unknown) => other === self || children.includes(other as object)
    });
    let self: unknown;
    const a = node();
    const b = node();
    const field = node([a, b]);
    const outside = node();
    self = field;
    expect(blurLeavesField(field, null)).toBe(true);
    expect(blurLeavesField(field, outside as unknown as EventTarget)).toBe(true);
    expect(blurLeavesField(field, b as unknown as EventTarget)).toBe(false);
    // En un control (no un contenedor) el destino nunca es hijo: siempre cuenta.
    self = a;
    expect(blurLeavesField(a, b as unknown as EventTarget)).toBe(true);
  });
});
