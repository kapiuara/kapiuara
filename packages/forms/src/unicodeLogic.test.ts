import { describe, expect, it } from "vitest";
import { isFormSpace, lowerFormText, trimFormSpace } from "./unicodeLogic";

const SPACES = [
  0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0x85, 0xa0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005,
  0x2006, 0x2007, 0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000
];

describe("trimFormSpace", () => {
  it("trims exactly the code points Go's unicode.IsSpace accepts", () => {
    const found: number[] = [];
    for (let code = 0; code <= 0xffff; code++) if (isFormSpace(code)) found.push(code);
    expect(found).toEqual(SPACES);
    const all = String.fromCodePoint(...SPACES);
    expect(trimFormSpace(`${all}a b${all}`)).toBe("a b");
    expect(trimFormSpace(all)).toBe("");
  });

  it("trims U+0085, which String.prototype.trim keeps", () => {
    expect(trimFormSpace("\u0085x\u0085")).toBe("x");
  });

  it("keeps U+FEFF, which String.prototype.trim removes", () => {
    expect(trimFormSpace("\ufeffx\ufeff")).toBe("\ufeffx\ufeff");
    expect(trimFormSpace(" \ufeff ")).toBe("\ufeff");
  });

  it("leaves inner spaces and an untrimmed text untouched", () => {
    expect(trimFormSpace("a \u0085 b")).toBe("a \u0085 b");
    expect(trimFormSpace("")).toBe("");
  });
});

describe("lowerFormText", () => {
  it("lowercases like toLowerCase for ordinary text", () => {
    expect(lowerFormText("Ñandú ÁRBOL Straße 123")).toBe("ñandú árbol straße 123");
    expect(lowerFormText("𐐀")).toBe("𐐨");
  });

  it("maps a capital sigma to σ whatever its position, never to the final ς", () => {
    expect(lowerFormText("ΟΔΟΣ")).toBe("οδοσ");
    expect(lowerFormText("Σ")).toBe("σ");
    expect(lowerFormText("ς")).toBe("ς");
  });

  it("maps the dotted capital I (U+0130) to a plain i, without the combining dot", () => {
    expect(lowerFormText("İstanbul")).toBe("istanbul");
    expect([...lowerFormText("İ")]).toHaveLength(1);
  });
});
