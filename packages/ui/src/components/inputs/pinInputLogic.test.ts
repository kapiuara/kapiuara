import { describe, expect, it } from "vitest";
import {
  joinPin,
  pinAfterBackspace,
  pinAfterInput,
  pinAfterPaste,
  sanitizePin,
  splitPin
} from "./pinInputLogic";

/*
 * La lógica de un código en cajas, separada del DOM.
 *
 * Trabaja sobre las CAJAS y no sobre un string porque una caja del medio puede quedar vacía, y un
 * string no tiene huecos. Acá viven los detalles que todo el mundo implementa mal a mano: que
 * pegar el código funcione desde CUALQUIER caja, que Backspace sobre una vacía borre la anterior y
 * se mueva ahí, y que un autocompletado que entrega los seis dígitos juntos no deje sólo uno.
 */
const B = (s: string, n = 6) => splitPin(s, n);

describe("sanitizePin", () => {
  it("numérico deja sólo dígitos", () => {
    expect(sanitizePin("1a2-3 4", "numeric")).toBe("1234");
  });
  it("alfanumérico deja letras y dígitos, en mayúscula", () => {
    expect(sanitizePin("a1-b2 c", "alphanumeric")).toBe("A1B2C");
  });
});

describe("splitPin y joinPin", () => {
  it("parte en `length` posiciones y rellena con vacías", () => {
    expect(splitPin("12", 4)).toEqual(["1", "2", "", ""]);
  });
  it("une sin los huecos: es lo que ve el consumidor", () => {
    expect(joinPin(["1", "2", "", "4"])).toBe("124");
  });
});

describe("pinAfterInput", () => {
  it("escribe en su caja y pasa a la siguiente", () => {
    expect(pinAfterInput(B("12"), 2, "3", "numeric")).toEqual({ boxes: B("123"), focus: 3 });
  });
  it("sobrescribe la posición sin correr el resto", () => {
    expect(pinAfterInput(B("123456"), 0, "9", "numeric")).toEqual({ boxes: B("923456"), focus: 1 });
  });
  it("en la última caja el foco se queda ahí", () => {
    expect(pinAfterInput(B("12345"), 5, "6", "numeric")).toEqual({ boxes: B("123456"), focus: 5 });
  });
  /* Un autocompletado de SMS entrega el código entero en UN evento: tomar sólo el primero deja un dígito. */
  it("un autocompletado con el código entero llena todas las cajas", () => {
    expect(pinAfterInput(B(""), 0, "123456", "numeric")).toEqual({ boxes: B("123456"), focus: 5 });
  });
  it("lo que el tipo no acepta no escribe ni mueve el foco", () => {
    expect(pinAfterInput(B("12"), 2, "x", "numeric")).toEqual({ boxes: B("12"), focus: 2 });
  });
});

describe("pinAfterPaste", () => {
  it("pegar el código entero desde la primera caja lo llena", () => {
    expect(pinAfterPaste(B(""), 0, "123456", "numeric")).toEqual({ boxes: B("123456"), focus: 5 });
  });
  /* El caso que casi nadie cubre: el cursor está en el medio y se pega igual. */
  it("pegar desde el medio llena desde ahí y no pisa lo anterior", () => {
    expect(pinAfterPaste(B("12"), 2, "3456", "numeric")).toEqual({ boxes: B("123456"), focus: 5 });
  });
  it("lo que sobra se descarta, no desborda", () => {
    expect(pinAfterPaste(B(""), 0, "1234567890", "numeric")).toEqual({ boxes: B("123456"), focus: 5 });
  });
  it("pegar con separadores limpia primero", () => {
    expect(pinAfterPaste(B(""), 0, "123 456", "numeric")).toEqual({ boxes: B("123456"), focus: 5 });
  });
});

describe("pinAfterBackspace", () => {
  it("sobre una caja con dígito, la vacía y se queda", () => {
    expect(pinAfterBackspace(B("123"), 2)).toEqual({ boxes: B("12"), focus: 2 });
  });
  /* Sobre una vacía borra LA ANTERIOR y se mueve: sin esto hay que apretar dos veces por dígito. */
  it("sobre una caja vacía, borra la anterior y se mueve ahí", () => {
    expect(pinAfterBackspace(B("12"), 2)).toEqual({ boxes: B("1"), focus: 1 });
  });
  it("en la primera caja vacía no hace nada", () => {
    expect(pinAfterBackspace(B(""), 0)).toEqual({ boxes: B(""), focus: 0 });
  });
  /* El hueco: vaciar una caja del medio NO corre las de atrás. Por eso la lógica usa cajas. */
  it("vaciar una caja del medio deja las de atrás en su lugar", () => {
    expect(pinAfterBackspace(B("123456"), 2)).toEqual({
      boxes: ["1", "2", "", "4", "5", "6"],
      focus: 2
    });
  });
});
