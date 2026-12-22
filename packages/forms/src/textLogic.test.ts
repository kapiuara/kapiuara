import { describe, expect, it } from "vitest";
import { listPipeTokens, pipeText, resolveText } from "./textLogic";
import type { KapiFormAnswers, KapiQuestionnaire } from "./model";

describe("resolveText", () => {
  const text = { es: "Nombre", en: "Name" };

  it("devuelve un texto simple tal cual", () => {
    expect(resolveText("Nombre", "en")).toBe("Nombre");
  });

  it("elige el locale exacto", () => {
    expect(resolveText({ es: "Nombre", "es-MX": "Nombre completo" }, "es-MX")).toBe("Nombre completo");
  });

  it("cae al idioma del locale", () => {
    expect(resolveText(text, "en-GB")).toBe("Name");
  });

  it("cae al locale de respaldo, y a su idioma", () => {
    expect(resolveText(text, "pt", "en")).toBe("Name");
    expect(resolveText(text, "pt", "en-GB")).toBe("Name");
  });

  it("sin coincidencias devuelve el primer texto", () => {
    expect(resolveText(text, "pt")).toBe("Nombre");
  });

  it("sin texto devuelve una cadena vacía", () => {
    expect(resolveText(undefined, "es")).toBe("");
    expect(resolveText({}, "es")).toBe("");
  });

  it("un idioma que se llama como una propiedad heredada no es un texto", () => {
    expect(resolveText({ es: "Nombre" }, "constructor")).toBe("Nombre");
  });
});

describe("pipeText", () => {
  const questionnaire: KapiQuestionnaire = {
    schemaVersion: 1,
    title: "Cuestionario",
    sections: [
      {
        id: "s0",
        title: "General",
        questions: [
          { id: "name", type: "short_text", title: "Nombre" },
          { id: "age", type: "number", title: "Edad" },
          { id: "since", type: "date", title: "Desde" },
          { id: "agrees", type: "yes_no", title: "De acuerdo" },
          {
            id: "color",
            type: "single_choice",
            title: "Color",
            other: true,
            options: [
              { id: "r", label: { es: "Rojo", en: "Red" } },
              { id: "g", label: { es: "Verde", en: "Green" } }
            ]
          },
          {
            id: "colors",
            type: "multiple_choice",
            title: "Colores",
            other: true,
            options: [
              { id: "r", label: "Rojo" },
              { id: "g", label: "Verde" }
            ]
          },
          {
            id: "rank",
            type: "ranking",
            title: "Orden",
            options: [
              { id: "r", label: "Rojo" },
              { id: "g", label: "Verde" }
            ]
          },
          { id: "docs", type: "file", title: "Archivos", maxFiles: 2 },
          { id: "ok", type: "consent", title: "Consentimiento", statement: "Acepto." }
        ]
      },
      {
        id: "s1",
        title: "{{element.label}}",
        repeatFor: { list: "items" },
        questions: [{ id: "score", type: "scale", title: "Puntaje", from: 1, to: 5 }]
      }
    ]
  };
  const answers: KapiFormAnswers = {
    answers: {
      name: { text: "Ana" },
      age: { number: 7.5 },
      since: { date: "2026-03-01" },
      agrees: { yesNo: true },
      color: { option: "g" },
      colors: { options: ["r", "other"], other: "Lila" },
      rank: { order: ["g", "r"] },
      docs: {
        files: [
          { id: "x1", name: "a.pdf" },
          { id: "x2", name: "b.pdf" }
        ]
      },
      ok: { accepted: true },
      score: { number: 1 }
    },
    repeated: { s1: { e1: { answers: { score: { number: 4 } } }, e2: {} } }
  };
  const pipe = (text: string, options = {}) => pipeText(text, answers, questionnaire, options);

  it("reemplaza un texto, un número y una fecha tal como vinieron", () => {
    expect(pipe("Hola, {{name}}: {{age}} desde {{since}}")).toBe("Hola, Ana: 7.5 desde 2026-03-01");
  });

  it("acepta espacios dentro de las llaves", () => {
    expect(pipe("{{ name }}")).toBe("Ana");
  });

  it("escribe sí y no con los textos que recibe, o con los de respaldo", () => {
    expect(pipe("{{agrees}}")).toBe("Sí");
    expect(pipe("{{agrees}}", { yesLabel: "Yes" })).toBe("Yes");
    expect(pipeText("{{agrees}}", { answers: { agrees: { yesNo: false } } }, questionnaire)).toBe("No");
  });

  it("escribe el texto de la opción elegida, en el idioma pedido", () => {
    expect(pipe("{{color}}")).toBe("Verde");
    expect(pipe("{{color}}", { locale: "en" })).toBe("Green");
  });

  it("escribe lo que la persona escribió en «Otro»", () => {
    expect(
      pipeText("{{color}}", { answers: { color: { option: "other", other: "Lila" } } }, questionnaire)
    ).toBe("Lila");
    expect(pipe("{{colors}}")).toBe("Rojo, Lila");
  });

  it("escribe un orden y los nombres de los archivos separados por coma", () => {
    expect(pipe("{{rank}} / {{docs}}")).toBe("Verde, Rojo / a.pdf, b.pdf");
  });

  it("una pregunta sin respuesta, o sin forma corta, deja una cadena vacía", () => {
    expect(pipeText("[{{name}}]", { answers: {} }, questionnaire)).toBe("[]");
    expect(pipe("[{{ok}}]")).toBe("[]");
  });

  it("lo que no nombra una pregunta queda como estaba escrito", () => {
    expect(pipe("{{nobody}} y {{ 1 + 1 }} y {single}")).toBe("{{nobody}} y {{ 1 + 1 }} y {single}");
  });

  it("dentro de una sección repetida lee primero el mismo elemento", () => {
    const element = { id: "e1", label: "Elemento uno" };
    expect(pipe("{{score}} en {{element.label}}", { sectionId: "s1", element })).toBe("4 en Elemento uno");
  });

  it("si el elemento no respondió, lee la respuesta general", () => {
    const element = { id: "e2", label: "Elemento dos" };
    expect(pipe("{{score}}", { sectionId: "s1", element })).toBe("1");
  });

  it("fuera de una sección repetida, {{element.label}} queda como estaba", () => {
    expect(pipe("{{element.label}}")).toBe("{{element.label}}");
  });

  it("no interpreta el resultado: una respuesta con llaves no se vuelve a reemplazar", () => {
    expect(
      pipeText("{{name}}", { answers: { name: { text: "{{age}} <b>" }, age: { number: 1 } } }, questionnaire)
    ).toBe("{{age}} <b>");
  });
});

describe("listPipeTokens", () => {
  it("lista los nombres en orden y sin repetir", () => {
    expect(listPipeTokens("{{a}} {{ b }} {{a}} {{element.label}} {no}")).toEqual(["a", "b", "element.label"]);
  });
});
