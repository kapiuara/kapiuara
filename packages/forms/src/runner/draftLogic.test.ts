import { describe, expect, it } from "vitest";
import { defaultDraftVersion, isFormAnswers } from "./draftLogic";

describe("isFormAnswers", () => {
  it("acepta respuestas generales y repetidas", () => {
    expect(isFormAnswers({ answers: {} })).toBe(true);
    expect(isFormAnswers({ answers: { q: { text: "x" } } })).toBe(true);
    expect(
      isFormAnswers({
        answers: {},
        repeated: { s: { e: { notApplicable: true }, f: { answers: { q: {} } } } }
      })
    ).toBe(true);
  });

  it.each([
    ["null", null],
    ["un texto", "x"],
    ["una lista", []],
    ["sin answers", {}],
    ["answers que no es un objeto", { answers: [] }],
    ["una respuesta que no es un objeto", { answers: { q: "x" } }],
    ["repeated que no es un objeto", { answers: {}, repeated: [] }],
    ["un elemento que no es un objeto", { answers: {}, repeated: { s: { e: 1 } } }],
    ["notApplicable que no es un booleano", { answers: {}, repeated: { s: { e: { notApplicable: "sí" } } } }],
    ["respuestas de un elemento mal formadas", { answers: {}, repeated: { s: { e: { answers: { q: 1 } } } } }]
  ])("rechaza %s", (_name, value) => {
    expect(isFormAnswers(value)).toBe(false);
  });
});

describe("defaultDraftVersion", () => {
  it("sale del id y de la versión del esquema", () => {
    expect(defaultDraftVersion({ id: "a", schemaVersion: 1 })).toBe("a@1");
    expect(defaultDraftVersion({ schemaVersion: 1 })).toBe("@1");
    expect(defaultDraftVersion({ id: "b", schemaVersion: 1 })).not.toBe(
      defaultDraftVersion({ id: "a", schemaVersion: 1 })
    );
  });
});
