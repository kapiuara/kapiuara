import { describe, expect, it } from "vitest";
import {
  caretForSignificant,
  countSignificant,
  cuitCheckDigit,
  formatCuit,
  formatCurrency,
  formatDni,
  isValidCuit,
  maskCurrencyInput,
  onlyDigits,
  parseCurrency
} from "./maskLogic";

describe("onlyDigits", () => {
  it("se queda con los dígitos y corta al máximo", () => {
    expect(onlyDigits("20-1234.5x6", 11)).toBe("20123456");
    expect(onlyDigits("123456789", 8)).toBe("12345678");
  });
});

describe("formatDni", () => {
  it("formato argentino 12.345.678", () => {
    expect(formatDni("12345678")).toBe("12.345.678");
  });
  it("DNI de 7 dígitos: 1.234.567", () => {
    expect(formatDni("1234567")).toBe("1.234.567");
  });
  it("mientras se tipea agrupa de a tres desde la derecha", () => {
    expect(formatDni("12")).toBe("12");
    expect(formatDni("1234")).toBe("1.234");
    expect(formatDni("")).toBe("");
  });
  it("ignora lo que no es dígito y corta en 8", () => {
    expect(formatDni("12.345.6789x")).toBe("12.345.678");
  });
});

describe("formatCuit", () => {
  it("formato 20-12345678-9", () => {
    expect(formatCuit("20123456789")).toBe("20-12345678-9");
  });
  it("mientras se tipea agrega los guiones", () => {
    expect(formatCuit("20")).toBe("20");
    expect(formatCuit("201")).toBe("20-1");
    expect(formatCuit("2012345678")).toBe("20-12345678");
  });
  it("ignora lo que no es dígito y corta en 11", () => {
    expect(formatCuit("20.12345678.9 99")).toBe("20-12345678-9");
  });
});

describe("cuitCheckDigit / isValidCuit", () => {
  it("calcula el dígito verificador (módulo 11)", () => {
    expect(cuitCheckDigit("2012345678")).toBe(6);
    expect(cuitCheckDigit("3369345023")).toBe(9);
  });
  it("resto 11 → dígito 0", () => {
    expect(cuitCheckDigit("2010000013")).toBe(0);
    expect(isValidCuit("20-10000013-0")).toBe(true);
  });
  it("resto 10 → no hay dígito válido", () => {
    expect(cuitCheckDigit("2010000005")).toBeNull();
    expect(isValidCuit("2010000005" + "0")).toBe(false);
  });
  it("valida con o sin guiones", () => {
    expect(isValidCuit("20-12345678-6")).toBe(true);
    expect(isValidCuit("33693450239")).toBe(true);
  });
  it("rechaza dígito verificador incorrecto", () => {
    expect(isValidCuit("20-12345678-9")).toBe(false);
  });
  it("incompleto no es válido", () => {
    expect(isValidCuit("20-1234567")).toBe(false);
    expect(cuitCheckDigit("201234")).toBeNull();
  });
});

describe("formatCurrency", () => {
  it("es-AR: $ 1.234,56", () => {
    expect(formatCurrency(1234.56)).toBe("$ 1.234,56");
  });
  it("siempre dos decimales", () => {
    expect(formatCurrency(0)).toBe("$ 0,00");
    expect(formatCurrency(1234567.8)).toBe("$ 1.234.567,80");
    expect(formatCurrency(5)).toBe("$ 5,00");
  });
  it("redondea a centavos", () => {
    expect(formatCurrency(0.005)).toBe("$ 0,01");
    expect(formatCurrency(2.675)).toBe("$ 2,68");
  });
  it("vacío sin valor", () => {
    expect(formatCurrency(null)).toBe("");
    expect(formatCurrency(Number.NaN)).toBe("");
  });
});

describe("parseCurrency", () => {
  it("lee el formato es-AR", () => {
    expect(parseCurrency("$ 1.234,56")).toBe(1234.56);
    expect(parseCurrency("1234,5")).toBe(1234.5);
    expect(parseCurrency("$ 0,00")).toBe(0);
  });
  it("vacío o sin dígitos → null", () => {
    expect(parseCurrency("")).toBeNull();
    expect(parseCurrency("$ ")).toBeNull();
    expect(parseCurrency("abc")).toBeNull();
  });
});

describe("maskCurrencyInput", () => {
  it("agrupa miles mientras se tipea", () => {
    expect(maskCurrencyInput("1234")).toBe("$ 1.234");
    expect(maskCurrencyInput("1234567")).toBe("$ 1.234.567");
  });
  it("coma decimal, como mucho dos decimales", () => {
    expect(maskCurrencyInput("1234,5")).toBe("$ 1.234,5");
    expect(maskCurrencyInput("1234,567")).toBe("$ 1.234,56");
    expect(maskCurrencyInput("1234,")).toBe("$ 1.234,");
  });
  it("una sola coma: las siguientes se ignoran", () => {
    expect(maskCurrencyInput("1,2,3")).toBe("$ 1,23");
  });
  it("coma al principio → 0,", () => {
    expect(maskCurrencyInput(",5")).toBe("$ 0,5");
  });
  it("saca ceros a la izquierda", () => {
    expect(maskCurrencyInput("007")).toBe("$ 7");
    expect(maskCurrencyInput("0")).toBe("$ 0");
  });
  it("los puntos tipeados o pegados son separadores de miles", () => {
    expect(maskCurrencyInput("$ 1.234")).toBe("$ 1.234");
  });
  it("sin dígitos queda vacío", () => {
    expect(maskCurrencyInput("")).toBe("");
    expect(maskCurrencyInput("$ ")).toBe("");
  });
});

describe("caret", () => {
  it("countSignificant cuenta dígitos y coma antes del cursor", () => {
    expect(countSignificant("12.345.678", 4)).toBe(3);
    expect(countSignificant("$ 1.234,5", 9)).toBe(6);
    expect(countSignificant("20-1", 4)).toBe(3);
  });
  it("caretForSignificant ubica el cursor después del n-ésimo significativo", () => {
    expect(caretForSignificant("12.345.678", 3)).toBe(4);
    expect(caretForSignificant("$ 1.234", 2)).toBe(5);
    expect(caretForSignificant("20-12345678-9", 11)).toBe(13);
  });
  it("n = 0 → antes del primer significativo (después del prefijo)", () => {
    expect(caretForSignificant("$ 1.234", 0)).toBe(2);
    expect(caretForSignificant("", 0)).toBe(0);
  });
  it("n mayor que lo disponible → al final", () => {
    expect(caretForSignificant("1.234", 9)).toBe(5);
  });
});

describe("importes negativos", () => {
  it("parseCurrency lee el signo que escribe formatCurrency", () => {
    expect(parseCurrency("-$ 1.500,00")).toBe(-1500);
    expect(parseCurrency(formatCurrency(-0.5))).toBe(-0.5);
    expect(parseCurrency("-$ 0,00")).toBe(0);
    expect(parseCurrency("-")).toBeNull();
  });

  it("maskCurrencyInput conserva un `-` inicial y lo ignora en cualquier otro lugar", () => {
    expect(maskCurrencyInput("-$ 1.5001")).toBe("-$ 15.001");
    expect(maskCurrencyInput("-")).toBe("-");
    expect(maskCurrencyInput("-5")).toBe("-$ 5");
    expect(maskCurrencyInput("1-5")).toBe("$ 15");
    expect(maskCurrencyInput("$ 1.500")).toBe("$ 1.500");
  });
});
