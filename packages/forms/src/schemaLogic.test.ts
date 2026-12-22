import { describe, expect, it } from "vitest";
import { KapiFormSchemaError, migrateQuestionnaire, validateQuestionnaire } from "./schemaLogic";
import type { KapiFormQuestion, KapiFormSection, KapiQuestionnaire } from "./model";

const abc = [
  { id: "a", label: "A" },
  { id: "b", label: "B" },
  { id: "c", label: "C" }
];
const text = (id: string): KapiFormQuestion => ({ id, type: "short_text", title: id });
const section = (
  id: string,
  questions: KapiFormQuestion[],
  extra: Partial<KapiFormSection> = {}
): KapiFormSection => ({
  id,
  title: id,
  questions,
  ...extra
});
const form = (...sections: KapiFormSection[]): KapiQuestionnaire => ({
  schemaVersion: 1,
  title: "Cuestionario",
  sections
});
/** Un cuestionario de una sección con las preguntas dadas, más una de texto para que haya qué responder. */
const withQuestions = (...questions: KapiFormQuestion[]) => form(section("s1", [text("base"), ...questions]));
const issues = (q: KapiQuestionnaire) =>
  validateQuestionnaire(q).map((issue) => `${issue.path}: ${issue.code}`);
/** Arma un cuestionario mal tipado a propósito, como llegaría desde un JSON escrito a mano. */
const loose = (value: unknown) => value as KapiQuestionnaire;
const Q = "sections[0].questions[1]";

describe("validateQuestionnaire", () => {
  it("un cuestionario bien armado no tiene problemas", () => {
    expect(issues(withQuestions({ id: "p1", type: "single_choice", title: "p1", options: abc }))).toEqual([]);
  });

  it("exige la versión del esquema que entiende", () => {
    expect(issues(loose({ ...form(section("s1", [text("p1")])), schemaVersion: 2 }))).toEqual([
      "schemaVersion: unsupported_version"
    ]);
  });

  it("exige el título del cuestionario, el de cada sección y el de cada pregunta", () => {
    const q = form(section("s1", [{ ...text("p1"), title: "  " }], { title: { es: "" } }));
    expect(issues({ ...q, title: "" })).toEqual([
      "title: missing_title",
      "sections[0].title: missing_title",
      "sections[0].questions[0].title: missing_title"
    ]);
  });

  it("un id lleva minúsculas, números y guion bajo, hasta 40 caracteres", () => {
    expect(
      issues(form(section("S 1", [text("p-1"), text("_p"), text("a".repeat(41)), text("ok_1")])))
    ).toEqual([
      "sections[0].id: invalid_id",
      "sections[0].questions[0].id: invalid_id",
      "sections[0].questions[1].id: invalid_id",
      "sections[0].questions[2].id: invalid_id"
    ]);
  });

  it("no admite ids repetidos de sección, de pregunta (en todo el cuestionario), de opción ni de fila", () => {
    const options = [abc[0]!, abc[0]!, abc[1]!];
    const q = form(
      section("s1", [text("p1"), { id: "m", type: "matrix", title: "m", rows: options, options }]),
      section("s1", [text("p1")])
    );
    expect(issues(q)).toEqual([
      "sections[0].questions[1].options[1].id: duplicate_id",
      "sections[0].questions[1].rows[1].id: duplicate_id",
      "sections[1].id: duplicate_id",
      "sections[1].questions[0].id: duplicate_id"
    ]);
  });

  it("reserva el id other en las preguntas de opciones", () => {
    const options = [...abc, { id: "other", label: "Otra" }];
    expect(issues(withQuestions({ id: "p1", type: "multiple_choice", title: "p1", options }))).toEqual([
      `${Q}.options[3].id: reserved_id`
    ]);
    expect(issues(withQuestions({ id: "p1", type: "ranking", title: "p1", options }))).toEqual([]);
  });

  it("exige el texto de cada opción, y la imagen con su origen y su texto alternativo", () => {
    const options = [abc[0]!, { id: "b", label: " " }, { id: "c", label: "C", image: { src: "", alt: "" } }];
    expect(issues(withQuestions({ id: "p1", type: "single_choice", title: "p1", options }))).toEqual([
      `${Q}.options[1].label: missing_label`,
      `${Q}.options[2].image.src: missing_image_src`,
      `${Q}.options[2].image.alt: missing_image_alt`
    ]);
  });

  it("un texto por idioma tiene que estar escrito en todos sus idiomas", () => {
    expect(issues(withQuestions({ ...text("p1"), title: { es: "Nombre", en: "" } }))).toEqual([
      `${Q}.title: missing_title`
    ]);
  });

  it("pide un tipo de pregunta conocido", () => {
    expect(
      issues(loose(withQuestions({ id: "p1", type: "slider", title: "p1" } as unknown as KapiFormQuestion)))
    ).toEqual([`${Q}.type: unknown_type`]);
  });

  it("una sección necesita preguntas, y el cuestionario al menos una para responder", () => {
    expect(issues(form(section("s1", []), section("s2", [{ id: "i1", type: "info", title: "i1" }])))).toEqual(
      ["sections[0].questions: no_questions", "sections: no_answerable_question"]
    );
  });

  it("admite hasta 300 preguntas", () => {
    const many = Array.from({ length: 301 }, (_, i) => text(`p${i}`));
    expect(issues(form(section("s1", many)))).toEqual(["sections: too_many_questions"]);
  });

  it("el nombre de la lista de una sección repetida sigue la forma de un id", () => {
    expect(issues(form(section("s1", [text("p1")], { repeatFor: { list: "Mi lista" } })))).toEqual([
      "sections[0].repeatFor.list: invalid_list_name"
    ]);
  });

  describe("lo que pide cada tipo", () => {
    const of = (question: KapiFormQuestion) => issues(withQuestions(question));

    it("número y fecha: el mínimo no supera al máximo, y las fechas son fechas", () => {
      expect(of({ id: "p1", type: "number", title: "p1", min: 5, max: 1 })).toEqual([
        `${Q}.min: min_above_max`
      ]);
      expect(of({ id: "p1", type: "date", title: "p1", min: "2026-05-01", max: "2026-01-01" })).toEqual([
        `${Q}.min: min_above_max`
      ]);
      expect(of({ id: "p1", type: "date", title: "p1", min: "01/05/2026", max: "2026-02-30" })).toEqual([
        `${Q}.min: invalid_date`,
        `${Q}.max: invalid_date`
      ]);
    });

    it("opción única: dos opciones, o una si tiene «Otro»", () => {
      expect(of({ id: "p1", type: "single_choice", title: "p1", options: [abc[0]!] })).toEqual([
        `${Q}.options: too_few_options`
      ]);
      expect(of({ id: "p1", type: "single_choice", title: "p1", options: [abc[0]!], other: true })).toEqual(
        []
      );
    });

    it("opción múltiple: las cantidades van de 1 al total de opciones, «Otro» incluido", () => {
      expect(of({ id: "p1", type: "multiple_choice", title: "p1", options: abc, min: 0, max: 4 })).toEqual([
        `${Q}.min: invalid_count`,
        `${Q}.max: invalid_count`
      ]);
      expect(
        of({ id: "p1", type: "multiple_choice", title: "p1", options: abc, other: true, min: 1.5, max: 4 })
      ).toEqual([`${Q}.min: invalid_count`]);
      expect(of({ id: "p1", type: "multiple_choice", title: "p1", options: abc, min: 3, max: 2 })).toEqual([
        `${Q}.min: min_above_max`
      ]);
    });

    it("escala: enteros entre 0 y 10, de menor a mayor, y el rango de su nombre", () => {
      expect(of({ id: "p1", type: "scale", title: "p1", from: 5, to: 5 })).toEqual([
        `${Q}.from: invalid_scale`
      ]);
      expect(of({ id: "p1", type: "scale", title: "p1", from: 0, to: 11 })).toEqual([
        `${Q}.from: invalid_scale`
      ]);
      expect(of({ id: "p1", type: "scale", title: "p1", from: 1, to: 10, preset: "nps" })).toEqual([
        `${Q}.preset: invalid_scale`
      ]);
      expect(of({ id: "p1", type: "scale", title: "p1", from: 0, to: 10, preset: "nps" })).toEqual([]);
      expect(of({ id: "p1", type: "scale", title: "p1", from: 1, to: 7, preset: "likert7" })).toEqual([]);
      expect(of({ id: "p1", type: "scale", title: "p1", from: 1, to: 6, preset: "semantic" })).toEqual([]);
    });

    it("matriz: filas, y opciones o una escala, nunca las dos", () => {
      expect(of({ id: "p1", type: "matrix", title: "p1", rows: [], options: [abc[0]!] })).toEqual([
        `${Q}.rows: no_rows`,
        `${Q}.options: too_few_options`
      ]);
      expect(
        of({ id: "p1", type: "matrix", title: "p1", rows: abc, options: abc, scale: { from: 1, to: 5 } })
      ).toEqual([`${Q}.scale: scale_and_options`]);
      expect(
        of({ id: "p1", type: "matrix", title: "p1", rows: abc, scale: { from: 5, to: 1 }, multiple: true })
      ).toEqual([`${Q}.scale: invalid_scale`, `${Q}.multiple: multiple_needs_options`]);
    });

    it("ordenar: dos opciones, y un máximo entre 1 y el total", () => {
      expect(of({ id: "p1", type: "ranking", title: "p1", options: [abc[0]!], max: 2 })).toEqual([
        `${Q}.options: too_few_options`,
        `${Q}.max: invalid_count`
      ]);
      expect(of({ id: "p1", type: "ranking", title: "p1", options: abc, max: 2 })).toEqual([]);
    });

    it("reparto: dos opciones y un total mayor que cero", () => {
      expect(of({ id: "p1", type: "constant_sum", title: "p1", options: [abc[0]!], total: 0 })).toEqual([
        `${Q}.options: too_few_options`,
        `${Q}.total: invalid_total`
      ]);
    });

    it("archivo: una cantidad entera y un tamaño mayor que cero", () => {
      expect(of({ id: "p1", type: "file", title: "p1", maxFiles: 0, maxSizeMb: -1 })).toEqual([
        `${Q}.maxFiles: invalid_count`,
        `${Q}.maxSizeMb: invalid_limit`
      ]);
    });

    it("consentimiento: el texto que se acepta", () => {
      expect(of({ id: "p1", type: "consent", title: "p1", statement: "" })).toEqual([
        `${Q}.statement: missing_statement`
      ]);
    });
  });

  describe("reglas", () => {
    const choice: KapiFormQuestion = {
      id: "c1",
      type: "single_choice",
      title: "c1",
      options: abc,
      other: true
    };
    const ruled = (question: string, operator: string, value?: string): KapiFormQuestion => ({
      ...text("p1"),
      visibleIf: loose({
        combine: "all",
        conditions: [{ question, operator, ...(value !== undefined && { value }) }]
      }) as never
    });
    const V = "sections[0].questions[2].visibleIf";
    const of = (...questions: KapiFormQuestion[]) => issues(withQuestions(...questions));

    it("pide all o any, y al menos una condición", () => {
      const q = { ...text("p1"), visibleIf: loose({ combine: "some", conditions: [] }) as never };
      expect(of(q)).toEqual([
        `${Q}.visibleIf.combine: invalid_combine`,
        `${Q}.visibleIf.conditions: no_conditions`
      ]);
    });

    it("una condición mira una pregunta anterior: no una posterior, ni una que no existe, ni un bloque informativo", () => {
      const forward = form(section("s1", [ruled("later", "answered"), text("later")]));
      expect(issues(forward)).toEqual([
        "sections[0].questions[0].visibleIf.conditions[0].question: unknown_question"
      ]);
      expect(of(choice, ruled("nobody", "answered"))).toEqual([
        `${V}.conditions[0].question: unknown_question`
      ]);
      expect(of({ id: "i1", type: "info", title: "i1" }, ruled("i1", "answered"))).toEqual([
        `${V}.conditions[0].question: unknown_question`
      ]);
      expect(of(ruled("p1", "answered"))).toEqual([
        `${Q}.visibleIf.conditions[0].question: unknown_question`
      ]);
    });

    it("la comparación tiene que servir para el tipo de la pregunta", () => {
      expect(of(choice, ruled("c1", "contains", "a"))).toEqual([
        `${V}.conditions[0].operator: invalid_operator`
      ]);
      expect(of({ id: "f1", type: "file", title: "f1" }, ruled("f1", "is", "x"))).toEqual([
        `${V}.conditions[0].operator: invalid_operator`
      ]);
      expect(of({ id: "f1", type: "file", title: "f1" }, ruled("f1", "answered"))).toEqual([]);
    });

    it("el valor tiene que ser una respuesta posible", () => {
      expect(of(choice, ruled("c1", "is", "z"))).toEqual([`${V}.conditions[0].value: invalid_value`]);
      expect(of(choice, ruled("c1", "is", "other"))).toEqual([]);
      expect(of({ id: "y1", type: "yes_no", title: "y1" }, ruled("y1", "is", "si"))).toEqual([
        `${V}.conditions[0].value: invalid_value`
      ]);
      expect(of({ id: "n1", type: "number", title: "n1" }, ruled("n1", "gte", "7,5"))).toEqual([
        `${V}.conditions[0].value: invalid_value`
      ]);
      expect(of({ id: "d1", type: "date", title: "d1" }, ruled("d1", "lte", "2026-02-30"))).toEqual([
        `${V}.conditions[0].value: invalid_value`
      ]);
      expect(of(text("t1"), ruled("t1", "contains", "  "))).toEqual([
        `${V}.conditions[0].value: invalid_value`
      ]);
      expect(of(text("t1"), ruled("t1", "answered"))).toEqual([]);
    });

    it("una pregunta de una sección repetida sólo se mira desde esa misma sección", () => {
      const repeated = section("s1", [text("r1"), ruled("r1", "answered")], { repeatFor: { list: "items" } });
      expect(issues(form(repeated))).toEqual([]);
      const outside = form(
        section("s1", [text("r1")], { repeatFor: { list: "items" } }),
        section("s2", [ruled("r1", "answered")])
      );
      expect(issues(outside)).toEqual([
        "sections[1].questions[0].visibleIf.conditions[0].question: other_repeated_section"
      ]);
    });

    it("la regla de una sección repetida no puede mirar sus propias preguntas ni las de otra repetida", () => {
      const rule = {
        combine: "all" as const,
        conditions: [{ question: "r1", operator: "answered" as const }]
      };
      const q = form(
        section("s1", [text("r1")], { repeatFor: { list: "items" } }),
        section("s2", [text("p2")], { repeatFor: { list: "items" }, visibleIf: rule })
      );
      expect(issues(q)).toEqual(["sections[1].visibleIf.conditions[0].question: other_repeated_section"]);
    });

    it("una sección repetida sí puede mirar una pregunta de una sección que no se repite", () => {
      const q = form(
        section("s0", [text("g")]),
        section("s1", [ruled("g", "answered")], { repeatFor: { list: "items" } })
      );
      expect(issues(q)).toEqual([]);
    });
  });

  describe("plantillas y mezcla", () => {
    it("una plantilla nombra una pregunta anterior", () => {
      const q = form(
        section("s1", [
          { ...text("p1"), title: "{{p2}}", help: "{{p1}}" },
          { ...text("p2"), title: "{{p1}} y {{ p1 }}" }
        ])
      );
      expect(issues(q)).toEqual([
        "sections[0].questions[0].title: pipe_forward",
        "sections[0].questions[0].help: pipe_forward"
      ]);
    });

    it("flags a template that names no question", () => {
      const q = form(
        section("s1", [
          text("p1"),
          { ...text("p2"), title: "{{p1}} y {{cualquiera}}", help: { es: "{{element.name}}", en: "ok" } },
          { id: "p3", type: "consent", title: "p3", statement: "{{nadie}} {{nadie}}" }
        ])
      );
      expect(issues(q)).toEqual([
        "sections[0].questions[1].title: unknown_pipe",
        "sections[0].questions[1].help: unknown_pipe",
        "sections[0].questions[2].statement: unknown_pipe"
      ]);
    });

    it("leaves alone braces that are not a template", () => {
      const q = form(section("s1", [{ ...text("p1"), title: "{{ dos palabras }} {{}} {uno} {{a-b}}" }]));
      expect(issues(q)).toEqual([]);
    });

    it("flags {{element.label}} outside a repeated section and accepts it inside one", () => {
      const q = form(
        section("s1", [{ ...text("p1"), title: "{{element.label}}", help: "{{element.label}}" }]),
        section("s2", [{ ...text("p2"), title: "{{element.label}}" }], { repeatFor: { list: "items" } })
      );
      expect(issues(q)).toEqual([
        "sections[0].questions[0].title: element_outside_repeated",
        "sections[0].questions[0].help: element_outside_repeated"
      ]);
    });

    it("flags shuffleSections, which the model forbids", () => {
      const q = loose({ ...form(section("s1", [text("p1")])), shuffleSections: true });
      expect(issues(q)).toEqual(["shuffleSections: shuffle_sections"]);
      expect(issues(loose({ ...form(section("s1", [text("p1")])), shuffleSections: false }))).toEqual([]);
    });

    it("una plantilla no puede leer una sección repetida desde afuera", () => {
      const q = form(
        section("s1", [text("r1")], { repeatFor: { list: "items" } }),
        section("s2", [{ ...text("p2"), title: "{{r1}}" }])
      );
      expect(issues(q)).toEqual(["sections[1].questions[0].title: pipe_forward"]);
    });

    it("una sección que mezcla sus preguntas no puede tener reglas ni plantillas entre ellas", () => {
      const rule = {
        combine: "all" as const,
        conditions: [{ question: "p1", operator: "answered" as const }]
      };
      const byRule = form(
        section("s1", [text("p1"), { ...text("p2"), visibleIf: rule }], { shuffleQuestions: true })
      );
      const byPipe = form(
        section("s1", [text("p1"), { ...text("p2"), title: "{{p1}}" }], { shuffleQuestions: true })
      );
      expect(issues(byRule)).toEqual(["sections[0].shuffleQuestions: shuffle_breaks_order"]);
      expect(issues(byPipe)).toEqual(["sections[0].shuffleQuestions: shuffle_breaks_order"]);
    });

    it("una sección mezclada sí puede depender de una sección anterior", () => {
      const rule = {
        combine: "all" as const,
        conditions: [{ question: "p1", operator: "answered" as const }]
      };
      const q = form(
        section("s0", [text("p1")]),
        section("s1", [{ ...text("p2"), visibleIf: rule }, text("p3")], { shuffleQuestions: true })
      );
      expect(issues(q)).toEqual([]);
    });
  });

  describe("un JSON que no tiene forma de cuestionario", () => {
    it("returns a problem for a null section or question instead of throwing", () => {
      const q = loose({
        schemaVersion: 1,
        title: "t",
        sections: [null, { id: "s1", title: "s1", questions: [null, text("p1"), "x"] }, 7]
      });
      expect(issues(q)).toEqual([
        "sections[0]: not_an_object",
        "sections[1].questions[0]: not_an_object",
        "sections[1].questions[2]: not_an_object",
        "sections[2]: not_an_object"
      ]);
      expect(validateQuestionnaire(q, { draft: true }).map((issue) => issue.code)).toEqual([
        "not_an_object",
        "not_an_object",
        "not_an_object",
        "not_an_object"
      ]);
    });

    it("returns a problem for a null option, row or condition", () => {
      const q = loose({
        schemaVersion: 1,
        title: "t",
        sections: [
          {
            id: "s1",
            title: "s1",
            questions: [
              text("p1"),
              { id: "p2", type: "single_choice", title: "p2", options: [null, ...abc] },
              {
                id: "p3",
                type: "matrix",
                title: "p3",
                rows: [{ id: "f1", label: "F1" }, null],
                options: abc
              },
              { ...text("p4"), visibleIf: { combine: "all", conditions: [null] } }
            ]
          }
        ]
      });
      expect(issues(q)).toEqual([
        "sections[0].questions[1].options[0]: not_an_object",
        "sections[0].questions[2].rows[1]: not_an_object",
        "sections[0].questions[3].visibleIf.conditions[0]: not_an_object"
      ]);
    });

    it("never throws, whatever sits where the model expects something else", () => {
      const garbage: unknown[] = [null, undefined, 0, 7, "x", true, [], [null], {}, { a: null }, [[]], [{}]];
      const question = (extra: object) => ({ id: "p1", type: "short_text", title: "p1", ...extra });
      const inSection = (questions: unknown) => ({
        schemaVersion: 1,
        title: "t",
        sections: [{ id: "s1", title: "s1", questions }]
      });
      const types = [
        "single_choice",
        "multiple_choice",
        "matrix",
        "ranking",
        "constant_sum",
        "scale",
        "date"
      ];
      const documents: unknown[] = [];
      for (const g of garbage) {
        documents.push(g, { schemaVersion: 1, title: g, sections: g }, { schemaVersion: 1, sections: [g] });
        documents.push(inSection(g), inSection([g]), inSection([question({ id: g, type: g, title: g })]));
        documents.push({
          ...inSection([question({})]),
          sections: [{ id: g, title: g, repeatFor: g, visibleIf: g }]
        });
        documents.push(inSection([question({}), question({ id: "p2", visibleIf: g, help: g })]));
        documents.push(
          inSection([question({}), question({ id: "p2", visibleIf: { combine: g, conditions: g } })]),
          inSection([question({}), question({ id: "p2", visibleIf: { combine: "all", conditions: [g] } })]),
          inSection([
            question({}),
            question({
              id: "p2",
              visibleIf: { combine: "all", conditions: [{ question: "p1", operator: "is", value: g }] }
            }),
            question({
              id: "p3",
              visibleIf: { combine: "all", conditions: [{ question: g, operator: g, value: g }] }
            })
          ])
        );
        for (const type of types) {
          documents.push(
            inSection([
              question({ type, options: g, rows: g, scale: g, min: g, max: g, total: g, preset: g })
            ]),
            inSection([question({ type, options: [g], rows: [g], from: g, to: g })]),
            inSection([
              question({ type, options: [{ id: g, label: g, image: g }], rows: [{ id: g, label: g }] })
            ]),
            inSection([question({ type, options: [{ id: "a", label: "A", image: { src: g, alt: g } }] })])
          );
        }
        documents.push(inSection([question({ type: "consent", statement: g })]));
        documents.push(inSection([question({ type: "file", maxFiles: g, maxSizeMb: g, accept: g })]));
      }
      for (const document of documents) {
        for (const draft of [false, true]) {
          const found = validateQuestionnaire(loose(document), { draft });
          expect(Array.isArray(found)).toBe(true);
          for (const issue of found) {
            expect(typeof issue.path).toBe("string");
            expect(typeof issue.code).toBe("string");
          }
        }
      }
    });
  });

  it("en modo borrador revisa sólo versión, ids, tipos y nombres de lista", () => {
    const q = loose({
      schemaVersion: 1,
      title: "",
      sections: [
        { id: "s1", title: "", repeatFor: { list: "X" }, questions: [] },
        {
          id: "s1",
          title: "",
          questions: [
            { id: "P1", type: "single_choice", title: "", options: [{ id: "other", label: "" }] },
            { id: "p2", type: "slider", title: "" }
          ]
        }
      ]
    });
    expect(validateQuestionnaire(q, { draft: true }).map((issue) => `${issue.path}: ${issue.code}`)).toEqual([
      "sections[0].repeatFor.list: invalid_list_name",
      "sections[1].id: duplicate_id",
      "sections[1].questions[0].id: invalid_id",
      "sections[1].questions[0].options[0].id: reserved_id",
      "sections[1].questions[1].type: unknown_type"
    ]);
  });
});

describe("migrateQuestionnaire", () => {
  it("devuelve un cuestionario de la versión actual tal como vino", () => {
    const q = form(section("s1", [text("p1")]));
    expect(migrateQuestionnaire(q)).toBe(q);
  });

  it("rechaza una versión más nueva con un error que dice cuál encontró y cuál entiende", () => {
    let caught: unknown;
    try {
      migrateQuestionnaire({ schemaVersion: 2, title: "t", sections: [] });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(KapiFormSchemaError);
    expect(caught).toMatchObject({
      name: "KapiFormSchemaError",
      code: "unsupported_version",
      found: 2,
      supported: 1
    });
  });

  it("rechaza lo que no es un cuestionario", () => {
    for (const input of [null, undefined, "x", [], {}, { schemaVersion: "1" }]) {
      expect(() => migrateQuestionnaire(input)).toThrow(KapiFormSchemaError);
    }
    expect(() => migrateQuestionnaire({})).toThrow(expect.objectContaining({ code: "not_a_questionnaire" }));
  });

  it("rejects a document of the current version that has no sections array", () => {
    for (const input of [
      { schemaVersion: 1 },
      { schemaVersion: 1, title: "t" },
      { schemaVersion: 1, sections: null },
      { schemaVersion: 1, sections: {} },
      { schemaVersion: 1, sections: "x" }
    ]) {
      expect(() => migrateQuestionnaire(input)).toThrow(
        expect.objectContaining({ name: "KapiFormSchemaError", code: "not_a_questionnaire", found: 1 })
      );
    }
    const empty = { schemaVersion: 1, sections: [] };
    expect(migrateQuestionnaire(empty)).toBe(empty);
  });

  it("still reports the version first when a newer document has another shape", () => {
    expect(() => migrateQuestionnaire({ schemaVersion: 2, pages: [] })).toThrow(
      expect.objectContaining({ code: "unsupported_version", found: 2 })
    );
  });
});
