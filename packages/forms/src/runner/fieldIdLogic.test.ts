import { describe, expect, it } from "vitest";
import { fieldIdPart, formFieldId } from "./fieldIdLogic";

describe("fieldIdPart", () => {
  it("keeps plain letters and digits and writes everything else as its code point", () => {
    expect(fieldIdPart("C1")).toBe("C1");
    expect(fieldIdPart("C 1")).toBe("C_20_1");
    expect(fieldIdPart("a/b")).toBe("a_2f_b");
    expect(fieldIdPart('x"y')).toBe("x_22_y");
    expect(fieldIdPart("año")).toBe("a_f1_o");
    expect(fieldIdPart("😀")).toBe("_1f600_");
    expect(fieldIdPart("")).toBe("");
  });

  it("never leaves whitespace nor anything a selector would need escaped", () => {
    for (const text of ["C 1", "a\tb", "a\nb", "a\u00a0b", "#.:[]>~+*'\"\\", "ñandú é", "@x"]) {
      expect(fieldIdPart(text)).toMatch(/^[A-Za-z0-9_]+$/);
    }
  });

  it("gives different parts to texts that differ only in what it replaces", () => {
    const texts = ["C 1", "C_1", "C-1", "C.1", "C_20_1", "C1", "C  1", "c 1"];
    expect(new Set(texts.map(fieldIdPart)).size).toBe(texts.length);
  });
});

describe("formFieldId", () => {
  it("outside a repeated section it is the prefix and the question id, as always", () => {
    expect(formFieldId("_r_1_", "puntaje_total", null)).toBe("_r_1_-puntaje_total");
  });

  it("in a repeated section it adds the element, encoded", () => {
    expect(formFieldId("_r_1_", "puntaje", "C 1")).toBe("_r_1_-puntaje-C_20_1");
    expect(formFieldId("_r_1_", "puntaje", "ventas")).toBe("_r_1_-puntaje-ventas");
  });

  it("a question and an element cannot be confused with another pair", () => {
    expect(formFieldId("p", "a", "b-c")).not.toBe(formFieldId("p", "a-b", "c"));
    expect(formFieldId("p", "a", "")).not.toBe(formFieldId("p", "a", null));
  });

  it("a question id that is not valid is encoded too", () => {
    expect(formFieldId("p", "mi pregunta", null)).toBe("p-mi_20_pregunta");
  });
});
