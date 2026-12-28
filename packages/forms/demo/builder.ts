import type { KapiBuilderListOption, KapiBuilderLocks, KapiQuestionnaireBuilderError } from "../src/builder";
import type { KapiQuestionnaire } from "@kapiuara/forms";

const options = (...labels: string[]) => labels.map((label, i) => ({ id: `o${i + 1}`, label }));

/** Un cuestionario con todos los tipos, condiciones y una sección que se repite. */
export const QUESTIONNAIRE: KapiQuestionnaire = {
  schemaVersion: 1,
  title: "Biblioteca del barrio",
  description: "Queremos saber cómo usas la biblioteca. Son cinco minutos.",
  sections: [
    {
      id: "visitas",
      title: "Tus visitas",
      questions: [
        { id: "intro", type: "info", title: "Piensa en los últimos tres meses." },
        {
          id: "frecuencia",
          type: "single_choice",
          title: "¿Con qué frecuencia vienes?",
          required: true,
          options: options("Todas las semanas", "Una vez al mes", "Casi nunca", "No vengo"),
          other: true
        },
        {
          id: "motivo",
          type: "long_text",
          title: "¿Qué te haría venir más seguido?",
          help: "Con una idea alcanza.",
          visibleIf: {
            combine: "any",
            conditions: [
              { question: "frecuencia", operator: "is", value: "o3" },
              { question: "frecuencia", operator: "is", value: "o4" }
            ]
          }
        },
        {
          id: "usos",
          type: "multiple_choice",
          title: "¿Para qué la usas?",
          options: options("Pedir libros", "Estudiar", "Usar las computadoras", "Ir a talleres"),
          max: 3,
          shuffleOptions: true
        },
        { id: "socio", type: "yes_no", title: "¿Tienes carné?", required: true },
        {
          id: "desde",
          type: "date",
          title: "¿Desde cuándo?",
          max: "2026-12-31",
          visibleIf: { combine: "all", conditions: [{ question: "socio", operator: "is", value: "yes" }] }
        }
      ]
    },
    {
      id: "opinion",
      title: "Tu opinión",
      description: "No hay respuestas correctas.",
      questions: [
        {
          id: "recomienda",
          type: "scale",
          title: "¿Cuánto la recomendarías?",
          from: 0,
          to: 10,
          preset: "nps",
          fromLabel: "Nada",
          toLabel: "Mucho"
        },
        {
          id: "aspectos",
          type: "matrix",
          title: "¿Cómo te parecen estos aspectos?",
          rows: [
            { id: "f1", label: "El horario" },
            { id: "f2", label: "El silencio" },
            { id: "f3", label: "La cantidad de libros" }
          ],
          options: options("Malo", "Regular", "Bueno")
        },
        {
          id: "prioridad",
          type: "ranking",
          title: "Ordena lo que mejorarías primero",
          options: options("Más horas", "Más libros", "Más mesas")
        },
        {
          id: "reparto",
          type: "constant_sum",
          title: "Reparte 100 puntos entre estas ideas",
          options: options("Talleres", "Libros nuevos", "Computadoras"),
          total: 100
        }
      ]
    },
    {
      id: "sala",
      title: "Sobre {{element.label}}",
      repeatFor: { list: "salas", allowNotApplicable: true, notApplicableLabel: "No la conozco" },
      questions: [
        { id: "horas", type: "number", title: "¿Cuántas horas pasas ahí por semana?", min: 0, max: 60 },
        { id: "mejora", type: "short_text", title: "¿Qué le falta?" }
      ]
    },
    {
      id: "cierre",
      title: "Antes de terminar",
      questions: [
        { id: "foto", type: "file", title: "Comparte una foto", maxFiles: 2, accept: ["image/*"] },
        {
          id: "acepta",
          type: "consent",
          title: "Permiso",
          statement: "Acepto que usen mis respuestas para mejorar la biblioteca.",
          required: true
        }
      ]
    }
  ]
};

export const EMPTY: KapiQuestionnaire = { schemaVersion: 1, title: "", sections: [] };

export const LISTS: KapiBuilderListOption[] = [
  {
    name: "salas",
    label: "Salas de la biblioteca",
    elements: [
      { id: "infantil", label: "Sala infantil" },
      { id: "lectura", label: "Sala de lectura" }
    ]
  },
  { name: "talleres", label: "Talleres", within: { list: "salas", key: "sala" } }
];

export const LOCKS: KapiBuilderLocks = {
  socio: { fixes: ["type", "repeat"], reason: "Ya tiene respuestas: el tipo no se puede cambiar." }
};

/** Lo que devolvería un servidor al guardar. */
export const ERRORS: KapiQuestionnaireBuilderError[] = [
  { questionId: "usos", field: "options", itemId: "o2", message: "Ya hay otra opción que dice lo mismo." },
  { questionId: "aspectos", field: "title", message: "Es demasiado parecida a otra pregunta." },
  {
    questionId: "motivo",
    field: "visibleIf",
    index: 1,
    part: "value",
    message: "Esa opción se va a quitar: elige otra."
  }
];
