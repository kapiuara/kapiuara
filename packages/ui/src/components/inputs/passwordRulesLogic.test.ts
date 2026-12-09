import { describe, expect, it } from "vitest";
import {
  DEFAULT_PASSWORD_REQUIREMENTS_LABELS as L,
  evaluatePasswordRules,
  passwordDigitRule,
  passwordLowercaseRule,
  passwordMinLengthRule,
  passwordSymbolRule,
  passwordUppercaseRule
} from "./passwordRulesLogic";

describe("evaluatePasswordRules", () => {
  it("devuelve una entrada por regla, en orden, con su estado", () => {
    const rules = [
      { id: "largo", test: (v: string) => v.length >= 3 },
      { id: "x", test: (v: string) => v.includes("x") }
    ];
    expect(evaluatePasswordRules(rules, "ab")).toEqual([
      { id: "largo", met: false },
      { id: "x", met: false }
    ]);
    expect(evaluatePasswordRules(rules, "abx")).toEqual([
      { id: "largo", met: true },
      { id: "x", met: true }
    ]);
  });

  it("sin reglas no hay entradas", () => {
    expect(evaluatePasswordRules([], "lo que sea")).toEqual([]);
  });
});

describe("reglas listas", () => {
  it("largo mínimo cuenta caracteres, no unidades UTF-16", () => {
    const rule = passwordMinLengthRule(3);
    expect(rule.id).toBe("minLength");
    expect(rule.test("ab")).toBe(false);
    expect(rule.test("abc")).toBe(true);
    expect(rule.test("a😀")).toBe(false);
    expect(rule.label(L)).toBe("Al menos 3 caracteres");
  });

  it("mayúscula y minúscula reconocen letras con tilde y la ñ", () => {
    expect(passwordUppercaseRule().test("ñandú")).toBe(false);
    expect(passwordUppercaseRule().test("Ñandú")).toBe(true);
    expect(passwordLowercaseRule().test("ÁRBOL")).toBe(false);
    expect(passwordLowercaseRule().test("ÁRBOl")).toBe(true);
  });

  it("número y símbolo", () => {
    expect(passwordDigitRule().test("abc")).toBe(false);
    expect(passwordDigitRule().test("ab3")).toBe(true);
    expect(passwordSymbolRule().test("abc 123")).toBe(false);
    expect(passwordSymbolRule().test("abc!")).toBe(true);
  });

  it("cada regla toma su texto de los labels (así el locale y la prop lo pisan)", () => {
    expect(passwordUppercaseRule().label(L)).toBe(L.uppercase);
    expect(passwordLowercaseRule().label(L)).toBe(L.lowercase);
    expect(passwordDigitRule().label(L)).toBe(L.digit);
    expect(passwordSymbolRule().label(L)).toBe(L.symbol);
    expect(passwordMinLengthRule(12).label({ ...L, minLength: "{n}+ chars" })).toBe("12+ chars");
  });
});
