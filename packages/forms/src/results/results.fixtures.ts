// Resultados inventados para los tests: todos los tipos, todos los motivos sin detalle, una sección
// repetida, textos largos y cantidades en cero. Los textos de los porcentajes y los promedios son a
// propósito distintos de lo que daría el número, para notar si alguien los recalcula.
import type {
  KapiQuestionnaireResultsData,
  KapiResultAbsenceReason,
  KapiResultDetail,
  KapiResultOption,
  KapiResultQuestion
} from "./types";

export const option = (
  id: string,
  label: string,
  count: number,
  percentage: number,
  percentageText = `≈${percentage} %`
): KapiResultOption => ({ id, label, count, percentage, percentageText });

export const absent = (reason: KapiResultAbsenceReason, message: string): KapiResultDetail => ({
  kind: "absent",
  reason,
  message
});

export const LONG_LABEL =
  "Me entero por un cartel en la puerta de la biblioteca o porque me lo cuenta alguien que ya la usa";

export const MINIMUM_MESSAGE = "Hay menos de 5 respuestas: no se muestra el detalle.";

export const yesNo: KapiResultQuestion = {
  id: "volveria",
  title: "¿Volverías a usar la sala?",
  total: { kind: "options", options: [option("si", "Sí", 90, 75), option("no", "No", 30, 25)] },
  cut: { kind: "options", options: [option("no", "No", 0, 0), option("si", "Sí", 12, 100)] }
};

export const multiple: KapiResultQuestion = {
  id: "como",
  title: "¿Cómo te enteras de las actividades?",
  total: {
    kind: "options",
    options: [
      option("cartel", LONG_LABEL, 80, 66.7),
      option("correo", "Correo", 0, 0),
      option("otro", "Otro", 7, 5.8)
    ],
    otherTexts: { items: ["Por la radio", "Un vecino"], total: 7 }
  },
  cut: null
};

export const scale: KapiResultQuestion = {
  id: "conforme",
  title: "¿Qué tan conforme estás?",
  total: {
    kind: "scale",
    average: 4.2166,
    averageText: "4,2 de 5",
    distribution: [option("1", "1", 4, 3.3), option("5", "5", 116, 96.7)]
  },
  cut: {
    kind: "scale",
    average: 3.9,
    averageText: "3,9 de 5",
    distribution: [option("1", "1", 2, 16.7), option("5", "5", 10, 83.3)]
  }
};

export const numeric: KapiResultQuestion = {
  id: "visitas",
  title: "¿Cuántas veces viniste este mes?",
  total: {
    kind: "number",
    average: 6.349,
    averageText: "6,3 visitas",
    minimum: 0.5,
    maximum: 1250,
    distribution: [option("0-5", "De 0 a 5", 70, 58.3), option("6", "6 o más", 50, 41.7)]
  },
  cut: null
};

export const dated: KapiResultQuestion = {
  id: "desde",
  title: "¿Desde cuándo eres socio?",
  total: {
    kind: "date",
    distribution: [option("2025", "2025", 20, 16.7), option("2026", "2026", 100, 83.3)]
  },
  cut: null
};

const AGREE = ["Nada", "Poco", "Mucho"];
const row = (id: string, label: string, answers: number, values: number[], averageText?: string) => ({
  id,
  label,
  answers,
  options: values.map((value, i) => option(`c${i}`, AGREE[i] ?? String(i), value, value)),
  ...(averageText !== undefined && { averageText })
});

export const matrix: KapiResultQuestion = {
  id: "aspectos",
  title: "¿Cómo ves cada aspecto?",
  total: {
    kind: "matrix",
    rows: [row("luz", "La luz", 118, [10, 20, 70], "2,6 pts"), row("ruido", "El ruido", 117, [50, 30, 20])]
  },
  cut: {
    kind: "matrix",
    rows: [row("luz", "La luz", 11, [0, 0, 100], "3,0 pts"), row("ruido", "El ruido", 12, [40, 40, 20])]
  }
};

export const wideMatrix: KapiResultQuestion = {
  id: "puntos",
  title: "Pon un puntaje a cada sala",
  total: {
    kind: "matrix",
    rows: [row("norte", "Sala norte", 100, [10, 10, 10, 10, 10, 10, 10, 10, 10, 10])]
  },
  cut: null
};

export const ranking: KapiResultQuestion = {
  id: "prioridad",
  title: "Ordena lo que mejorarías",
  total: {
    kind: "ranking",
    items: [
      { id: "horario", label: "El horario", average: 1.4444, averageText: "1,4.º", first: 71 },
      { id: "sillas", label: "Las sillas", average: 2.1, averageText: "2,1.º", first: 0 }
    ]
  },
  cut: {
    kind: "ranking",
    items: [
      { id: "sillas", label: "Las sillas", average: 1.2, averageText: "1,2.º", first: 9 },
      { id: "horario", label: "El horario", average: 1.8, averageText: "1,8.º", first: 3 }
    ]
  }
};

export const texts: KapiResultQuestion = {
  id: "comentario",
  title: "¿Quieres contarnos algo más?",
  total: {
    kind: "text",
    texts: { items: Array.from({ length: 12 }, (_, i) => `Comentario ${i + 1}`), total: 640 }
  },
  cut: null
};

export const NO_ANSWERS = "Nadie respondió esta pregunta.";
export const NOT_APPLICABLE = "Esta pregunta no corresponde a este grupo.";

export const absentTotals: KapiResultQuestion[] = [
  { id: "a1", title: "Total bajo el mínimo", total: absent("minimum", MINIMUM_MESSAGE), cut: null },
  { id: "a2", title: "Total sin respuestas", total: absent("no_answers", NO_ANSWERS), cut: null },
  { id: "a3", title: "Total que no aplica", total: absent("not_applicable", NOT_APPLICABLE), cut: null }
];

export const absentCuts: KapiResultQuestion[] = [
  { ...yesNo, id: "b1", title: "Corte bajo el mínimo", cut: absent("minimum", MINIMUM_MESSAGE) },
  { ...scale, id: "b2", title: "Corte sin respuestas", cut: absent("no_answers", NO_ANSWERS) },
  { ...texts, id: "b3", title: "Corte que no aplica", cut: absent("not_applicable", NOT_APPLICABLE) }
];

export const RESULTS: KapiQuestionnaireResultsData = {
  participation: {
    invited: 300,
    responded: 120,
    percentage: 40,
    percentageText: "40,0 % exacto",
    answers: 131
  },
  minimum: 5,
  included: 128,
  pending: 3,
  notice: "Las respuestas nuevas entran cada noche.",
  filters: [
    {
      id: "sede",
      label: "Sede",
      options: [
        { value: "n", label: "Norte", available: true },
        { value: "s", label: "Sur", available: false }
      ]
    },
    { id: "turno", label: "Turno", options: [{ value: "m", label: "Mañana", available: true }] }
  ],
  sections: [
    {
      id: "uso",
      title: "Sobre el uso",
      total: { answers: 120, notApplicable: 0 },
      cut: { answers: 12, notApplicable: 2 },
      questions: [yesNo, multiple, scale, numeric, dated]
    },
    {
      id: "salas",
      title: "Sobre cada sala",
      repeated: true,
      total: { answers: 210, notApplicable: 14 },
      cut: { answers: 3, notApplicable: 1 },
      questions: [matrix, wideMatrix, ranking, texts, ...absentTotals, ...absentCuts]
    }
  ]
};
