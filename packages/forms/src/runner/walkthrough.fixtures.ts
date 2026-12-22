// Un cuestionario con todos los tipos de pregunta dentro de una sección repetida, y elementos cuyos
// ids traen lo que un `id` del DOM no admite. Contenido inventado y neutro.
import type { KapiFormLists, KapiFormQuestion, KapiQuestionnaire } from "../model";

const OPTIONS = [
  { id: "a", label: "Opción A" },
  { id: "b", label: "Opción B" }
];

/** Una pregunta de cada tipo, todas opcionales salvo donde se indique. El título es `T <id>` y la ayuda `H <id>`. */
export const everyQuestion = (required: readonly string[] = []): KapiFormQuestion[] => {
  const base = (id: string) => ({
    id,
    title: `T ${id}`,
    help: `H ${id}`,
    ...(required.includes(id) && { required: true })
  });
  return [
    { ...base("short"), type: "short_text" },
    { ...base("long"), type: "long_text" },
    { ...base("number"), type: "number" },
    { ...base("date"), type: "date" },
    { ...base("yesno"), type: "yes_no" },
    { ...base("single"), type: "single_choice", options: OPTIONS },
    { ...base("dropdown"), type: "single_choice", presentation: "dropdown", options: OPTIONS },
    { ...base("multi"), type: "multiple_choice", options: OPTIONS },
    { ...base("scale"), type: "scale", from: 1, to: 5 },
    {
      ...base("matrix"),
      type: "matrix",
      rows: [
        { id: "r1", label: "Fila uno" },
        { id: "r2", label: "Fila dos" }
      ],
      options: OPTIONS
    },
    { ...base("ranking"), type: "ranking", options: OPTIONS },
    { ...base("sum"), type: "constant_sum", total: 10, options: OPTIONS },
    { ...base("file"), type: "file" },
    { ...base("consent"), type: "consent", statement: "Lo que se acepta." },
    { id: "info", type: "info", title: "T info", help: "H info" }
  ];
};

/** Todos los tipos, en una sección que se repite por curso. */
export const everyTypeRepeated = (required: readonly string[] = []): KapiQuestionnaire => ({
  schemaVersion: 1,
  id: "todos_repetidos",
  title: "Todos los tipos",
  sections: [
    {
      id: "por_curso",
      title: "Curso {{element.label}}",
      repeatFor: { list: "cursos" },
      questions: everyQuestion(required)
    }
  ]
});

/** Todos los tipos, en una sección común. */
export const everyTypePlain = (required: readonly string[] = []): KapiQuestionnaire => ({
  schemaVersion: 1,
  id: "todos",
  title: "Todos los tipos",
  sections: [{ id: "unica", title: "Única", questions: everyQuestion(required) }]
});

/** Ids que vienen de otro sistema: espacios, barras, comillas, acentos, y tres que sólo difieren en el separador. */
export const HOSTILE_COURSES: KapiFormLists = {
  cursos: [
    { id: "C 1", label: "Uno" },
    { id: "C_1", label: "Dos" },
    { id: "C-1", label: "Tres" },
    { id: "a/b", label: "Cuatro" },
    { id: 'x"y', label: "Cinco" },
    { id: "año ñandú", label: "Seis" }
  ]
};

export const SAFE_COURSES: KapiFormLists = { cursos: [{ id: "c1", label: "Uno" }] };
