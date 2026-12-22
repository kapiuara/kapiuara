import { describe, expect, it } from "vitest";
import { checkFormAnswer, cleanFormText, isFormDate } from "./answerLogic";
import {
  evaluateQuestionnaire,
  formItemKey,
  getFormProgress,
  listFormSteps,
  parseFormNumber
} from "./evaluateLogic";
import type { KapiFormAnswers, KapiFormLists, KapiFormQuestion, KapiQuestionnaire } from "./model";

/* Las reglas de qué se muestra, qué está mal y qué se guarda viven en los casos de contrato
 * (`contract.test.ts`). Acá va lo que esos casos no pueden decir: los números de un error, la
 * numeración, el avance y los pasos. */

const questionnaire: KapiQuestionnaire = {
  schemaVersion: 1,
  title: "Cuestionario",
  sections: [
    {
      id: "s0",
      title: "General",
      questions: [
        { id: "intro", type: "info", title: "Lee esto antes de empezar" },
        { id: "g", type: "yes_no", title: "¿Sigue?", required: true },
        {
          id: "why",
          type: "short_text",
          title: "¿Por qué no?",
          visibleIf: { combine: "all", conditions: [{ question: "g", operator: "is", value: "no" }] }
        },
        { id: "note", type: "long_text", title: "Algo más" }
      ]
    },
    {
      id: "s1",
      title: "Por elemento",
      repeatFor: { list: "items", allowNotApplicable: true },
      questions: [
        { id: "score", type: "scale", title: "Puntaje", required: true, from: 1, to: 5 },
        { id: "detail", type: "short_text", title: "Detalle" }
      ]
    },
    {
      id: "s2",
      title: "Sólo si sigue",
      visibleIf: { combine: "all", conditions: [{ question: "g", operator: "is", value: "yes" }] },
      questions: [{ id: "last", type: "number", title: "Último" }]
    },
    {
      id: "s3",
      title: "Sin nada a la vista",
      questions: [
        {
          id: "never",
          type: "short_text",
          title: "Nunca",
          visibleIf: { combine: "all", conditions: [{ question: "last", operator: "is", value: "-1" }] }
        }
      ]
    }
  ]
};
const lists: KapiFormLists = {
  items: [
    { id: "e1", label: "Elemento uno" },
    { id: "e2", label: "Elemento dos" }
  ]
};
const answers: KapiFormAnswers = {
  answers: { g: { yesNo: true }, note: { text: "x" } },
  repeated: { s1: { e1: { answers: { score: { number: 4 } } }, e2: { notApplicable: true } } }
};
const evaluation = evaluateQuestionnaire(questionnaire, answers, lists);

describe("formItemKey", () => {
  it("es el id, o id@elemento en una sección repetida", () => {
    expect(formItemKey("p1")).toBe("p1");
    expect(formItemKey("p1", null)).toBe("p1");
    expect(formItemKey("p1", "e1")).toBe("p1@e1");
  });
});

describe("numbering", () => {
  it("numera las preguntas visibles desde 1, sin contar los bloques informativos ni dejar huecos", () => {
    expect(evaluation.numbering).toEqual({ g: 1, note: 2, "score@e1": 3, "detail@e1": 4, last: 5 });
  });

  it("se recalcula cuando una respuesta muestra u oculta preguntas", () => {
    const other = evaluateQuestionnaire(questionnaire, { answers: { g: { yesNo: false } } }, lists);
    expect(other.numbering).toEqual({
      g: 1,
      why: 2,
      note: 3,
      "score@e1": 4,
      "detail@e1": 5,
      "score@e2": 6,
      "detail@e2": 7
    });
  });
});

describe("getFormProgress", () => {
  it("cuenta las respondidas sobre las que se pueden responder, en total y por sección", () => {
    expect(getFormProgress(evaluation)).toEqual({
      answered: 3,
      answerable: 5,
      sections: [
        { sectionId: "s0", elementId: null, notApplicable: false, answered: 2, answerable: 2 },
        { sectionId: "s1", elementId: "e1", notApplicable: false, answered: 1, answerable: 2 },
        { sectionId: "s1", elementId: "e2", notApplicable: true, answered: 0, answerable: 0 },
        { sectionId: "s2", elementId: null, notApplicable: false, answered: 0, answerable: 1 },
        { sectionId: "s3", elementId: null, notApplicable: false, answered: 0, answerable: 0 }
      ]
    });
  });

  it("una respuesta inválida no cuenta como respondida", () => {
    const bad = evaluateQuestionnaire(
      questionnaire,
      { answers: { g: { yesNo: true }, last: { text: "x" } } },
      {}
    );
    expect(getFormProgress(bad)).toMatchObject({ answered: 1, answerable: 3 });
  });
});

describe("listFormSteps", () => {
  it("por sección: un paso por sección visible y uno por elemento de una repetida", () => {
    expect(listFormSteps(evaluation, "section")).toEqual([
      { sectionId: "s0", elementId: null, notApplicable: false, questionIds: ["intro", "g", "note"] },
      { sectionId: "s1", elementId: "e1", notApplicable: false, questionIds: ["score", "detail"] },
      { sectionId: "s1", elementId: "e2", notApplicable: true, questionIds: [] },
      { sectionId: "s2", elementId: null, notApplicable: false, questionIds: ["last"] }
    ]);
  });

  it("por pregunta: un paso por pregunta visible, bloques informativos incluidos", () => {
    expect(
      listFormSteps(evaluation, "question").map((step) => [step.sectionId, step.elementId, step.questionIds])
    ).toEqual([
      ["s0", null, ["intro"]],
      ["s0", null, ["g"]],
      ["s0", null, ["note"]],
      ["s1", "e1", ["score"]],
      ["s1", "e1", ["detail"]],
      ["s1", "e2", []],
      ["s2", null, ["last"]]
    ]);
  });

  it("una sección visible sin ninguna pregunta visible no da paso", () => {
    expect(evaluation.visible.some((item) => item.sectionId === "s3")).toBe(true);
    expect(listFormSteps(evaluation, "section").some((step) => step.sectionId === "s3")).toBe(false);
  });
});

describe("los números de cada error", () => {
  const one = (question: KapiFormQuestion, value: Parameters<typeof checkFormAnswer>[1]) =>
    checkFormAnswer(question, value);
  const options = [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
    { id: "c", label: "C" }
  ];

  it("too_long trae el máximo", () => {
    expect(one({ id: "p", type: "short_text", title: "p" }, { text: "a".repeat(501) })).toEqual({
      status: "invalid",
      code: "too_long",
      params: { max: 500 }
    });
  });

  it("range trae sólo los límites que la pregunta tiene", () => {
    expect(one({ id: "p", type: "number", title: "p", min: 1 }, { number: 0 })).toMatchObject({
      params: { min: 1 }
    });
    expect(one({ id: "p", type: "scale", title: "p", from: 1, to: 5 }, { number: 9 })).toMatchObject({
      code: "range",
      params: { min: 1, max: 5 }
    });
    expect(
      one({ id: "p", type: "date", title: "p", max: "2026-03-31" }, { date: "2026-04-01" })
    ).toMatchObject({
      params: { max: "2026-03-31" }
    });
  });

  it("count trae el mínimo y el máximo", () => {
    expect(
      one({ id: "p", type: "multiple_choice", title: "p", options, min: 2, max: 3 }, { options: ["a"] })
    ).toMatchObject({
      code: "count",
      params: { min: 2, max: 3 }
    });
  });

  it("sum trae el total, y size el límite en MiB", () => {
    expect(
      one({ id: "p", type: "constant_sum", title: "p", options, total: 10 }, { amounts: { a: 1 } })
    ).toMatchObject({
      code: "sum",
      params: { total: 10 }
    });
    expect(
      one(
        { id: "p", type: "file", title: "p", maxSizeMb: 2 },
        { files: [{ id: "x", name: "a", size: 3 * 1024 * 1024 }] }
      )
    ).toMatchObject({ code: "size", params: { maxSizeMb: 2 } });
  });

  it("el evaluador pasa esos números al error", () => {
    const q: KapiQuestionnaire = {
      schemaVersion: 1,
      title: "t",
      sections: [
        { id: "s1", title: "s", questions: [{ id: "p", type: "number", title: "p", min: 1, max: 3 }] }
      ]
    };
    expect(evaluateQuestionnaire(q, { answers: { p: { number: 9 } } }).errors).toEqual([
      { sectionId: "s1", elementId: null, questionId: "p", code: "range", params: { min: 1, max: 3 } }
    ]);
  });
});

describe("ids que también son palabras del lenguaje", () => {
  const withId = (id: string): KapiQuestionnaire => ({
    schemaVersion: 1,
    title: "t",
    sections: [{ id: "s1", title: "s", questions: [{ id, type: "short_text", title: "p", required: true }] }]
  });

  it("una pregunta llamada constructor sin responder está sin responder", () => {
    expect(evaluateQuestionnaire(withId("constructor"), { answers: {} }).errors.map((e) => e.code)).toEqual([
      "required"
    ]);
  });

  it("una respuesta a una pregunta llamada __proto__ se guarda como una clave más", () => {
    const given = JSON.parse('{"answers":{"__proto__":{"text":"x"}}}') as KapiFormAnswers;
    const result = evaluateQuestionnaire(withId("__proto__"), given);
    expect(result.errors).toEqual([]);
    expect(Object.keys(result.cleaned.answers)).toEqual(["__proto__"]);
    expect(Object.getPrototypeOf(result.cleaned.answers)).toBe(Object.prototype);
  });
});

describe("volver a evaluar lo guardado", () => {
  const matrix: KapiQuestionnaire = {
    schemaVersion: 1,
    title: "Cuestionario",
    sections: [
      {
        id: "s1",
        title: "S1",
        questions: [
          {
            id: "m",
            type: "matrix",
            title: "m",
            required: true,
            rows: [
              { id: "f1", label: "F1" },
              { id: "f2", label: "F2" }
            ],
            options: [
              { id: "a", label: "A" },
              { id: "b", label: "B" }
            ]
          }
        ]
      }
    ]
  };

  it("a half-filled required matrix is not kept, so its cleaned re-evaluates to required", () => {
    // Igual que el evaluador de origen: una respuesta inválida no se guarda, así que `cleaned` no
    // puede decir que la matriz quedó a medias. El código `incomplete` vive sólo en la primera pasada.
    const first = evaluateQuestionnaire(matrix, { answers: { m: { rows: { f1: { option: "a" } } } } });
    expect(first.errors.map((e) => e.code)).toEqual(["incomplete"]);
    expect(first.cleaned).toEqual({ answers: {} });
    const again = evaluateQuestionnaire(matrix, first.cleaned);
    expect(again.errors.map((e) => e.code)).toEqual(["required"]);
    expect(again.cleaned).toEqual(first.cleaned);
  });
});

describe("textos como los compara y recorta Go", () => {
  const other: KapiFormQuestion = {
    id: "p",
    type: "single_choice",
    title: "p",
    other: true,
    options: [{ id: "a", label: "A" }]
  };

  it("an «Otro» text made only of U+0085 is missing; one made of U+FEFF is kept", () => {
    expect(checkFormAnswer(other, { option: "other", other: "\u0085" })).toEqual({
      status: "invalid",
      code: "other"
    });
    expect(checkFormAnswer(other, { option: "other", other: "\ufeff" })).toEqual({
      status: "valid",
      value: { option: "other", other: "\ufeff" }
    });
  });

  it("cleanFormText trims U+0085 and keeps U+FEFF", () => {
    expect(cleanFormText("\u0085 a \u0085")).toBe("a");
    expect(cleanFormText("\ufeffa\ufeff")).toBe("\ufeffa\ufeff");
  });
});

describe("ayudantes", () => {
  it("cleanFormText quita los caracteres de control y conserva saltos de línea y tabulaciones", () => {
    expect(cleanFormText("  a\u0000b\r\n\tc\u007f  ")).toBe("ab\n\tc");
    expect(cleanFormText(undefined)).toBe("");
  });

  it("isFormDate exige una fecha AAAA-MM-DD que exista", () => {
    expect(isFormDate("2028-02-29")).toBe(true);
    expect(isFormDate("2026-02-29")).toBe(false);
    expect(isFormDate("1900-02-29")).toBe(false);
    expect(isFormDate("2000-02-29")).toBe(true);
    expect(isFormDate("2026-13-01")).toBe(false);
    expect(isFormDate("2026-3-1")).toBe(false);
    expect(isFormDate(20260301)).toBe(false);
  });

  it("parseFormNumber acepta sólo un decimal con punto", () => {
    expect(parseFormNumber("7.5")).toBe(7.5);
    expect(parseFormNumber("-2")).toBe(-2);
    expect(parseFormNumber("1e3")).toBe(1000);
    for (const text of ["", " 8", "8 ", "7,5", "0x10", "Infinity", "NaN", "1e999", "ocho"]) {
      expect(parseFormNumber(text), text).toBeNull();
    }
    expect(parseFormNumber(undefined)).toBeNull();
  });
});
