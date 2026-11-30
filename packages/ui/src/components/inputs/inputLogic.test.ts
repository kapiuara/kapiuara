import { describe, expect, it } from "vitest";
import { hasAdornments, hasValue, inputBoxClasses, present, tipoDeCampo } from "./inputLogic";

describe("hasAdornments", () => {
  it("sin adornos no hay envoltorio", () => {
    expect(hasAdornments({})).toBe(false);
    expect(hasAdornments({ startIcon: null, prefix: undefined, clearable: false })).toBe(false);
  });
  it("cualquier adorno pide el envoltorio", () => {
    expect(hasAdornments({ startIcon: "i" })).toBe(true);
    expect(hasAdornments({ endIcon: "i" })).toBe(true);
    expect(hasAdornments({ prefix: "$" })).toBe(true);
    expect(hasAdornments({ suffix: "kg" })).toBe(true);
    expect(hasAdornments({ clearable: true })).toBe(true);
    expect(hasAdornments({ shortcut: "/" })).toBe(true);
  });
  it("un atajo vacío no pide el envoltorio", () => {
    expect(hasAdornments({ shortcut: "" })).toBe(false);
  });
  it("0 es un prefijo válido", () => {
    expect(hasAdornments({ prefix: 0 })).toBe(true);
  });
});

describe("present", () => {
  it("null, undefined, false y vacío no se dibujan", () => {
    expect([null, undefined, false, true, ""].map((n) => present(n))).toEqual([
      false,
      false,
      false,
      false,
      false
    ]);
    expect([0, "$"].map((n) => present(n))).toEqual([true, true]);
  });
});

describe("hasValue", () => {
  it("vacío, null o undefined no tienen valor", () => {
    expect(hasValue(undefined)).toBe(false);
    expect(hasValue(null)).toBe(false);
    expect(hasValue("")).toBe(false);
    expect(hasValue([])).toBe(false);
  });
  it("texto, números y listas con algo sí", () => {
    expect(hasValue("a")).toBe(true);
    expect(hasValue(0)).toBe(true);
    expect(hasValue(["x"])).toBe(true);
  });
});

describe("inputBoxClasses", () => {
  it("base md sin modificadores", () => {
    expect(inputBoxClasses()).toBe("kapi-inputbox kapi-inputbox--md");
    expect(inputBoxClasses({ size: "md" })).toBe("kapi-inputbox kapi-inputbox--md");
  });
  it("combina tamaño, estado, deshabilitado y clase extra", () => {
    expect(inputBoxClasses({ size: "sm", status: "err", disabled: true, className: "x" })).toBe(
      "kapi-inputbox kapi-inputbox--sm kapi-inputbox--err is-disabled x"
    );
    expect(inputBoxClasses({ size: "lg", status: "ok" })).toBe(
      "kapi-inputbox kapi-inputbox--lg kapi-inputbox--ok"
    );
  });
});

/*
 * EL TIPO EFECTIVO DEL CAMPO, como lógica pura, para poder probarlo.
 *
 * El `!disabled` es lo único que evita un frame con la contraseña en claro al deshabilitarse:
 * React pinta y DESPUÉS corre el efecto que resetea el estado. Dentro del componente eso no se
 * puede afirmar —`act()` vacía los efectos antes de que un test mire—, así que la decisión sale a
 * una función y acá sí se prueba. Antes era una línea sostenida por un comentario.
 */
describe("tipoDeCampo", () => {
  it("sólo muestra la contraseña con `reveal`, revelada y habilitada", () => {
    expect(tipoDeCampo({ reveal: true, revealed: true, disabled: false })).toBe("text");
  });

  it("deshabilitado la tapa aunque el estado diga que está revelada", () => {
    expect(tipoDeCampo({ reveal: true, revealed: true, disabled: true })).toBeUndefined();
  });

  it("sin `reveal` o sin revelar, no toca el tipo", () => {
    expect(tipoDeCampo({ reveal: false, revealed: true, disabled: false })).toBeUndefined();
    expect(tipoDeCampo({ reveal: true, revealed: false, disabled: false })).toBeUndefined();
  });
});
