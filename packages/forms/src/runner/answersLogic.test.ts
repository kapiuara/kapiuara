import { describe, expect, it } from "vitest";
import {
  hasFormAnswers,
  isNotApplicable,
  readFormAnswer,
  writeFormAnswer,
  writeNotApplicable
} from "./answersLogic";
import type { KapiFormAnswers } from "../model";

const general = { sectionId: "s", elementId: null, questionId: "q" };
const repeated = { sectionId: "s", elementId: "e", questionId: "q" };

describe("writeFormAnswer / readFormAnswer", () => {
  it("escribe y lee una respuesta general sin tocar lo que recibe", () => {
    const before: KapiFormAnswers = { answers: { otra: { text: "x" } } };
    const after = writeFormAnswer(before, general, { text: "hola" });
    expect(after).toEqual({ answers: { otra: { text: "x" }, q: { text: "hola" } } });
    expect(before).toEqual({ answers: { otra: { text: "x" } } });
    expect(readFormAnswer(after, general)).toEqual({ text: "hola" });
  });

  it("con `undefined` borra la respuesta", () => {
    const after = writeFormAnswer({ answers: { q: { text: "x" } } }, general, undefined);
    expect(after).toEqual({ answers: {} });
    expect(readFormAnswer(after, general)).toBeUndefined();
  });

  it("escribe dentro del elemento de una sección repetida y conserva los demás", () => {
    const before: KapiFormAnswers = {
      answers: {},
      repeated: { s: { otro: { answers: { q: { number: 1 } } } } }
    };
    const after = writeFormAnswer(before, repeated, { number: 4 });
    expect(after.repeated).toEqual({
      s: { otro: { answers: { q: { number: 1 } } }, e: { answers: { q: { number: 4 } } } }
    });
    expect(readFormAnswer(after, repeated)).toEqual({ number: 4 });
    expect(readFormAnswer(after, general)).toBeUndefined();
  });

  it("un id que se llama como algo heredado es una clave propia más", () => {
    const place = { sectionId: "s", elementId: null, questionId: "__proto__" };
    const after = writeFormAnswer({ answers: {} }, place, { text: "x" });
    expect(Object.keys(after.answers)).toEqual(["__proto__"]);
    expect(readFormAnswer(after, place)).toEqual({ text: "x" });
    expect(readFormAnswer({ answers: {} }, { ...place, questionId: "constructor" })).toBeUndefined();
  });
});

describe("writeNotApplicable", () => {
  it("marca el elemento y conserva lo que ya estaba respondido", () => {
    const answered = writeFormAnswer({ answers: {} }, repeated, { number: 4 });
    const skipped = writeNotApplicable(answered, "s", "e", true);
    expect(isNotApplicable(skipped, "s", "e")).toBe(true);
    expect(readFormAnswer(skipped, repeated)).toEqual({ number: 4 });
    const back = writeNotApplicable(skipped, "s", "e", false);
    expect(isNotApplicable(back, "s", "e")).toBe(false);
    expect(back.repeated).toEqual({ s: { e: { answers: { q: { number: 4 } } } } });
  });
});

describe("hasFormAnswers", () => {
  it("mira las respuestas generales, las repetidas y los elementos salteados", () => {
    expect(hasFormAnswers({ answers: {} })).toBe(false);
    expect(hasFormAnswers({ answers: {}, repeated: { s: { e: {} } } })).toBe(false);
    expect(hasFormAnswers({ answers: { q: { text: "x" } } })).toBe(true);
    expect(hasFormAnswers({ answers: {}, repeated: { s: { e: { notApplicable: true } } } })).toBe(true);
    expect(hasFormAnswers(writeFormAnswer({ answers: {} }, repeated, { number: 1 }))).toBe(true);
  });
});
