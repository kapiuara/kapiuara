import { describe, expect, it } from "vitest";
import { KAPI_FORM_ERROR_CODES } from "../model";
import type { KapiFormOption, KapiFormQuestion } from "../model";
import { formErrorMessage, formatFormAnswer, formatFormDate, formatFormNumber } from "./displayLogic";
import { DEFAULT_QUESTIONNAIRE_LABELS as tx } from "./labels";

const NUMBER: KapiFormQuestion = { id: "edad", type: "number", title: "Edad" };
const DATE: KapiFormQuestion = { id: "alta", type: "date", title: "Alta" };

describe("formErrorMessage", () => {
  it("cada código tiene su texto", () => {
    const texts = KAPI_FORM_ERROR_CODES.map((code) => formErrorMessage(tx, { code }, "es", NUMBER));
    expect(texts.every((text) => text.length > 0)).toBe(true);
    expect(new Set(texts.filter((text) => text !== tx.errorFormat)).size).toBe(
      KAPI_FORM_ERROR_CODES.length - 1
    );
  });

  it("completa los números del error", () => {
    expect(formErrorMessage(tx, { code: "too_long", params: { max: 500 } }, "es", NUMBER)).toBe(
      "Escribe hasta 500 caracteres."
    );
    expect(formErrorMessage(tx, { code: "range", params: { min: 1, max: 5 } }, "es", NUMBER)).toBe(
      "Elige un valor entre 1 y 5."
    );
    expect(formErrorMessage(tx, { code: "range", params: { min: 0 } }, "es", NUMBER)).toBe(
      "Elige un valor desde 0."
    );
    expect(formErrorMessage(tx, { code: "range", params: { max: 9.5 } }, "es", NUMBER)).toBe(
      "Elige un valor hasta 9,5."
    );
    expect(formErrorMessage(tx, { code: "count", params: { min: 1, max: 2 } }, "es", NUMBER)).toBe(
      "Elige entre 1 y 2."
    );
    expect(formErrorMessage(tx, { code: "count", params: { max: 3 } }, "es", NUMBER)).toBe("Elige hasta 3.");
    expect(formErrorMessage(tx, { code: "count", params: { min: 2 } }, "es", NUMBER)).toBe(
      "Elige al menos 2."
    );
    expect(formErrorMessage(tx, { code: "sum", params: { total: 100 } }, "es", NUMBER)).toBe(
      "Lo que repartes tiene que sumar 100."
    );
    expect(formErrorMessage(tx, { code: "size", params: { maxSizeMb: 2 } }, "es", NUMBER)).toBe(
      "Cada archivo puede pesar hasta 2 MB."
    );
  });

  it("los límites de una fecha se escriben como fecha", () => {
    expect(
      formErrorMessage(tx, { code: "range", params: { min: "2026-01-01", max: "2026-12-31" } }, "es", NUMBER)
    ).toBe("Elige un valor entre 1 de enero de 2026 y 31 de diciembre de 2026.");
  });

  it("passes the question as the last argument of every error label", () => {
    const seen: string[] = [];
    const note =
      (name: string) =>
      (...args: unknown[]): string => {
        const question = args.at(-1) as KapiFormQuestion;
        seen.push(`${name}:${question.id}:${args.length}`);
        return name;
      };
    const labels = {
      ...tx,
      errorRequired: note("required"),
      errorFormat: note("format"),
      errorTooLong: note("too_long"),
      errorRange: note("range"),
      errorOption: note("option"),
      errorOther: note("other"),
      errorCount: note("count"),
      errorIncomplete: note("incomplete"),
      errorSum: note("sum"),
      errorSize: note("size")
    };
    for (const code of KAPI_FORM_ERROR_CODES)
      expect(formErrorMessage(labels, { code }, "es", DATE)).toBe(code);
    expect(seen).toEqual([
      "required:alta:1",
      "format:alta:1",
      "too_long:alta:2",
      "range:alta:3",
      "option:alta:1",
      "other:alta:1",
      "count:alta:3",
      "incomplete:alta:1",
      "sum:alta:2",
      "size:alta:2"
    ]);
  });

  it("a text by question type: one message for a number, another for a date", () => {
    const labels = {
      ...tx,
      errorFormat: (question: KapiFormQuestion) =>
        question.type === "date" ? "Escribe una fecha válida" : "Escribe un número"
    };
    expect(formErrorMessage(labels, { code: "format" }, "es", NUMBER)).toBe("Escribe un número");
    expect(formErrorMessage(labels, { code: "format" }, "es", DATE)).toBe("Escribe una fecha válida");
  });
});

describe("formatFormDate / formatFormNumber", () => {
  it("escriben para leer en el idioma", () => {
    expect(formatFormDate("2026-03-03", "es")).toBe("3 de marzo de 2026");
    expect(formatFormDate("no es fecha", "es")).toBe("no es fecha");
    expect(formatFormNumber(1234.5, "es")).toBe("1234,5");
    expect(formatFormNumber(0.125, "en")).toBe("0.125");
  });
});

describe("formatFormAnswer", () => {
  const ctx = { text: (option: KapiFormOption) => String(option.label), locale: "es", labels: tx };
  const options = [
    { id: "a", label: "Alfa" },
    { id: "b", label: "Beta" }
  ];
  const q = (question: object) => ({ id: "q", title: "t", ...question }) as KapiFormQuestion;

  it("sin respuesta no hay renglones", () => {
    expect(formatFormAnswer(q({ type: "short_text" }), undefined, ctx)).toEqual([]);
    expect(formatFormAnswer(q({ type: "consent", statement: "s" }), {}, ctx)).toEqual([]);
  });

  it("los tipos simples dan un renglón", () => {
    expect(formatFormAnswer(q({ type: "long_text" }), { text: "hola" }, ctx)).toEqual(["hola"]);
    expect(formatFormAnswer(q({ type: "number" }), { number: 2.5 }, ctx)).toEqual(["2,5"]);
    expect(formatFormAnswer(q({ type: "scale", from: 0, to: 10 }), { number: 9 }, ctx)).toEqual(["9"]);
    expect(formatFormAnswer(q({ type: "date" }), { date: "2026-03-03" }, ctx)).toEqual([
      "3 de marzo de 2026"
    ]);
    expect(formatFormAnswer(q({ type: "yes_no" }), { yesNo: false }, ctx)).toEqual(["No"]);
    expect(formatFormAnswer(q({ type: "consent", statement: "s" }), { accepted: true }, ctx)).toEqual([
      "Aceptado"
    ]);
  });

  it("las opciones se leen por su texto, y «Otro» por lo que se escribió", () => {
    expect(formatFormAnswer(q({ type: "single_choice", options }), { option: "b" }, ctx)).toEqual(["Beta"]);
    expect(
      formatFormAnswer(
        q({ type: "single_choice", options, other: true }),
        { option: "other", other: "Gamma" },
        ctx
      )
    ).toEqual(["Gamma"]);
    expect(
      formatFormAnswer(
        q({ type: "multiple_choice", options, other: true }),
        { options: ["a", "other"], other: "Gamma" },
        ctx
      )
    ).toEqual(["Alfa", "Gamma"]);
  });

  it("un orden lleva su lugar, un reparto su monto y un archivo su nombre", () => {
    expect(formatFormAnswer(q({ type: "ranking", options }), { order: ["b", "a"] }, ctx)).toEqual([
      "1. Beta",
      "2. Alfa"
    ]);
    expect(
      formatFormAnswer(q({ type: "constant_sum", options, total: 100 }), { amounts: { b: 60, a: 40 } }, ctx)
    ).toEqual(["Alfa: 40", "Beta: 60"]);
    expect(formatFormAnswer(q({ type: "file" }), { files: [{ id: "1", name: "a.pdf" }] }, ctx)).toEqual([
      "a.pdf"
    ]);
  });

  it("una matriz da un renglón por fila respondida", () => {
    const rows = [
      { id: "r1", label: "Uno" },
      { id: "r2", label: "Dos" },
      { id: "r3", label: "Tres" }
    ];
    expect(
      formatFormAnswer(
        q({ type: "matrix", rows, options }),
        { rows: { r2: { option: "a" }, r1: { options: ["a", "b"] } } },
        ctx
      )
    ).toEqual(["Uno: Alfa, Beta", "Dos: Alfa"]);
    expect(
      formatFormAnswer(
        q({ type: "matrix", rows, scale: { from: 1, to: 5 } }),
        { rows: { r3: { number: 4 } } },
        ctx
      )
    ).toEqual(["Tres: 4"]);
  });

  it("un bloque informativo no tiene respuesta", () => {
    expect(formatFormAnswer(q({ type: "info" }), { text: "x" }, ctx)).toEqual([]);
  });
});
