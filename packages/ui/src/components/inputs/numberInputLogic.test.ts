import { describe, expect, it } from "vitest";
import {
  AUTO_AMOUNT_MAX_DECIMALS,
  clampAmount,
  editableAmount,
  formatAmount,
  parseTypedAmount,
  roundAmount,
  sanitizeAmountText
} from "./numberInputLogic";

describe("parseTypedAmount", () => {
  it("reads a decimal comma and a decimal point alike", () => {
    expect(parseTypedAmount("1234,56")).toBe(1234.56);
    expect(parseTypedAmount("1234.56")).toBe(1234.56);
    expect(parseTypedAmount("12,5")).toBe(12.5);
    expect(parseTypedAmount(",5")).toBe(0.5);
    expect(parseTypedAmount("5,")).toBe(5);
  });

  it("ignores thousands separators, whichever convention was pasted", () => {
    expect(parseTypedAmount("1.234,56")).toBe(1234.56);
    expect(parseTypedAmount("1,234.56")).toBe(1234.56);
    expect(parseTypedAmount("1.234.567")).toBe(1234567);
    expect(parseTypedAmount("1,234,567.8")).toBe(1234567.8);
    expect(parseTypedAmount("$ 1.234,50")).toBe(1234.5);
    expect(parseTypedAmount("1 234,5")).toBe(1234.5);
  });

  it("reads a single separator before exactly three digits as thousands when fewer than three decimals are kept", () => {
    expect(parseTypedAmount("1.234")).toBe(1234);
    expect(parseTypedAmount("1,234", { decimals: 0 })).toBe(1234);
    expect(parseTypedAmount("0,234")).toBe(0.23);
    expect(parseTypedAmount("1,234", { decimals: 3 })).toBe(1.234);
  });

  it("rounds to the decimals kept", () => {
    expect(parseTypedAmount("1,0051")).toBe(1.01);
    expect(parseTypedAmount("0,005")).toBe(0.01);
    expect(parseTypedAmount("12,7", { decimals: 0 })).toBe(13);
    expect(parseTypedAmount("0,12345", { decimals: 4 })).toBe(0.1235);
  });

  it("returns null for an empty text and undefined for what is not a number yet", () => {
    expect(parseTypedAmount("")).toBeNull();
    expect(parseTypedAmount("   ")).toBeNull();
    expect(parseTypedAmount("-", { allowNegative: true })).toBeUndefined();
    expect(parseTypedAmount(",")).toBeUndefined();
    expect(parseTypedAmount("abc")).toBeUndefined();
    expect(parseTypedAmount("1.234,56,7")).toBeUndefined();
  });

  it("keeps the sign only when negatives are allowed", () => {
    expect(parseTypedAmount("-12,5")).toBe(12.5);
    expect(parseTypedAmount("-12,5", { allowNegative: true })).toBe(-12.5);
    expect(parseTypedAmount("\u221212,5", { allowNegative: true })).toBe(-12.5);
    expect(Object.is(parseTypedAmount("-0", { allowNegative: true }), 0)).toBe(true);
  });
});

describe("sanitizeAmountText", () => {
  it("keeps digits and separators, and the leading minus only when allowed", () => {
    expect(sanitizeAmountText("$ 1.234,5a")).toBe("1.234,5");
    expect(sanitizeAmountText("-12")).toBe("12");
    expect(sanitizeAmountText("-1-2", { allowNegative: true })).toBe("-12");
    expect(sanitizeAmountText("1-2", { allowNegative: true })).toBe("12");
  });
});

describe("formatAmount", () => {
  it("groups thousands and fixes the decimals with Spanish separators by default", () => {
    expect(formatAmount(1234.56)).toBe("1.234,56");
    expect(formatAmount(1000)).toBe("1.000,00");
    expect(formatAmount(1234567.5)).toBe("1.234.567,50");
    expect(formatAmount(-1234.5)).toBe("-1.234,50");
  });

  it("honors decimals, 0 included", () => {
    expect(formatAmount(1234.56, { decimals: 0 })).toBe("1.235");
    expect(formatAmount(1.5, { decimals: 3 })).toBe("1,500");
    expect(formatAmount(1.005)).toBe("1,01");
  });

  it("takes the separators from the locale and survives an invalid one", () => {
    expect(formatAmount(1234.56, { locale: "en-US" })).toBe("1,234.56");
    expect(formatAmount(1234.56, { locale: "es-AR" })).toBe("1.234,56");
    expect(formatAmount(1234.56, { locale: "no_valido" })).toBe("1.234,56");
  });

  it("is empty without a finite number", () => {
    expect(formatAmount(null)).toBe("");
    expect(formatAmount(undefined)).toBe("");
    expect(formatAmount(Number.NaN)).toBe("");
  });
});

describe("editableAmount", () => {
  it("writes no thousands separators and only the decimals the amount has", () => {
    expect(editableAmount(1000)).toBe("1000");
    expect(editableAmount(1234.5)).toBe("1234,5");
    expect(editableAmount(-1234.56)).toBe("-1234,56");
    expect(editableAmount(1234.5, { locale: "en-US" })).toBe("1234.5");
    expect(editableAmount(null)).toBe("");
  });

  it("is read back by parseTypedAmount", () => {
    for (const n of [0, 0.5, 1000, 1234.56, 999999.99]) {
      expect(parseTypedAmount(editableAmount(n))).toBe(n);
    }
    expect(parseTypedAmount(editableAmount(1.234, { decimals: 3 }), { decimals: 3 })).toBe(1.234);
  });
});

describe("roundAmount / clampAmount", () => {
  it("rounds without binary noise and never yields -0", () => {
    expect(roundAmount(1.005)).toBe(1.01);
    expect(roundAmount(2.675)).toBe(2.68);
    expect(roundAmount(-1.005)).toBe(-1.01);
    expect(Object.is(roundAmount(-0.001), 0)).toBe(true);
    expect(roundAmount(1e21)).toBe(1e21);
  });

  it("clamps to the optional bounds", () => {
    expect(clampAmount(5, { min: 10 })).toBe(10);
    expect(clampAmount(500, { max: 100 })).toBe(100);
    expect(clampAmount(50, { min: 10, max: 100 })).toBe(50);
    expect(clampAmount(50)).toBe(50);
  });
});

describe('decimals "auto"', () => {
  it("reads every decimal typed, up to the cap, and a lone separator as the decimal one", () => {
    expect(parseTypedAmount("3,14159", { decimals: "auto" })).toBe(3.14159);
    expect(parseTypedAmount("1,234", { decimals: "auto" })).toBe(1.234);
    expect(parseTypedAmount("1.234,5", { decimals: "auto" })).toBe(1234.5);
    expect(parseTypedAmount("0,12345678901234", { decimals: "auto" })).toBe(0.123456789);
    expect(AUTO_AMOUNT_MAX_DECIMALS).toBe(10);
  });

  it("writes only the decimals the amount has, at rest and while editing", () => {
    expect(formatAmount(30, { decimals: "auto" })).toBe("30");
    expect(formatAmount(1234.5, { decimals: "auto" })).toBe("1.234,5");
    expect(formatAmount(3.14159, { decimals: "auto" })).toBe("3,14159");
    expect(formatAmount(3.14159, { decimals: "auto", locale: "en" })).toBe("3.14159");
    expect(editableAmount(3.14159, { decimals: "auto" })).toBe("3,14159");
    expect(editableAmount(1234, { decimals: "auto" })).toBe("1234");
  });
});

describe("parseTypedAmount · separators that are not thousands groups", () => {
  it("does not read a repeated separator as thousands unless the groups are thousands groups", () => {
    // A bouncing comma key: reading it as thousands multiplied the amount by 100 without notice.
    expect(parseTypedAmount("1234,,50")).toBeUndefined();
    expect(parseTypedAmount("1,2,3")).toBeUndefined();
    expect(parseTypedAmount("1,2,")).toBeUndefined();
    expect(parseTypedAmount("12..5")).toBeUndefined();
    expect(parseTypedAmount("1.23.456")).toBeUndefined();
  });

  it("rejects a malformed thousands part before the decimal separator", () => {
    expect(parseTypedAmount("1.2,5")).toBeUndefined();
    expect(parseTypedAmount("12,34.5")).toBeUndefined();
  });

  it("still reads real thousands groups, typed or pasted", () => {
    expect(parseTypedAmount("1.234.567")).toBe(1234567);
    expect(parseTypedAmount("1,234,567")).toBe(1234567);
    expect(parseTypedAmount("12.345.678,90")).toBe(12345678.9);
    expect(parseTypedAmount("1,234.50")).toBe(1234.5);
    expect(parseTypedAmount("1.234,50")).toBe(1234.5);
    expect(parseTypedAmount("1.234")).toBe(1234);
    expect(parseTypedAmount("1234,50")).toBe(1234.5);
    expect(parseTypedAmount(".5")).toBe(0.5);
    expect(parseTypedAmount("1.234,")).toBe(1234);
  });
});

describe('decimals "auto" · the group separator of the locale followed by three digits is thousands', () => {
  it("reads 15.000 as fifteen thousand in a locale that groups with a point", () => {
    expect(parseTypedAmount("15.000", { decimals: "auto", locale: "es-AR" })).toBe(15000);
    expect(parseTypedAmount("1.500", { decimals: "auto", locale: "es-AR" })).toBe(1500);
    expect(parseTypedAmount("1.234", { decimals: "auto" })).toBe(1234);
    expect(parseTypedAmount("1.500.000", { decimals: "auto", locale: "es-AR" })).toBe(1500000);
  });

  it("keeps the other forms as decimals", () => {
    expect(parseTypedAmount("1.5", { decimals: "auto", locale: "es-AR" })).toBe(1.5);
    expect(parseTypedAmount("1.50", { decimals: "auto", locale: "es-AR" })).toBe(1.5);
    expect(parseTypedAmount("1.2345", { decimals: "auto", locale: "es-AR" })).toBe(1.2345);
    expect(parseTypedAmount("3,14159", { decimals: "auto", locale: "es-AR" })).toBe(3.14159);
    expect(parseTypedAmount("1,234", { decimals: "auto", locale: "es-AR" })).toBe(1.234);
    expect(parseTypedAmount("0.500", { decimals: "auto", locale: "es-AR" })).toBe(0.5);
  });

  it("follows the separator of the locale", () => {
    expect(parseTypedAmount("1,234", { decimals: "auto", locale: "en" })).toBe(1234);
    expect(parseTypedAmount("1.234", { decimals: "auto", locale: "en" })).toBe(1.234);
  });

  it("reads back what the field writes while editing", () => {
    for (const locale of ["es-AR", "en"]) {
      for (const value of [1.234, 15000, 1234.5, 0.125]) {
        expect(
          parseTypedAmount(editableAmount(value, { decimals: "auto", locale }), { decimals: "auto", locale })
        ).toBe(value);
      }
    }
  });

  it("leaves fixed decimals as they were", () => {
    expect(parseTypedAmount("1.234", { decimals: 2, locale: "en" })).toBe(1234);
    expect(parseTypedAmount("1,234", { decimals: 2, locale: "es-AR" })).toBe(1234);
    expect(parseTypedAmount("1.234", { decimals: 3, locale: "en" })).toBe(1.234);
    expect(parseTypedAmount("1.234", { decimals: 3, locale: "es-AR" })).toBe(1.234);
    expect(parseTypedAmount("1.234", { decimals: 4 })).toBe(1.234);
    expect(parseTypedAmount("1,234", { decimals: 3, locale: "en" })).toBe(1.234);
  });
});
