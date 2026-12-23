// La «API» de resultados del demo: datos inventados y deterministas. Arma el total y, con un filtro,
// el corte, ya con sus porcentajes y promedios escritos, que es lo que haría un servidor.
import type {
  KapiQuestionnaireResultsData,
  KapiResultDetail,
  KapiResultFilterValue,
  KapiResultOption,
  KapiResultQuestion,
  KapiResultSectionSide
} from "@kapiuara/forms";

const MINIMUM = 5;
const TOTAL = 184;

/** Cuántas personas quedan con cada valor de filtro, y cuánto corre las respuestas hacia un lado. */
const FILTERS = [
  {
    id: "sede",
    label: "Sede",
    options: [
      { value: "norte", label: "Sala Norte", share: 0.45, tilt: 0.35 },
      { value: "sur", label: "Sala Sur", share: 0.5, tilt: -0.3 },
      { value: "este", label: "Sala Este", share: 0, tilt: 0 }
    ]
  },
  {
    id: "edad",
    label: "Edad",
    options: [
      { value: "joven", label: "Hasta 25 años", share: 0.3, tilt: 0.5 },
      { value: "adulta", label: "De 26 a 64 años", share: 0.68, tilt: -0.1 },
      { value: "mayor", label: "65 años o más", share: 0.02, tilt: 0 }
    ]
  },
  {
    id: "turno",
    label: "Turno en el que vienes",
    options: [
      { value: "manana", label: "Mañana", share: 0.55, tilt: -0.2 },
      { value: "tarde", label: "Tarde", share: 0.4, tilt: 0.25 }
    ]
  }
];

const decimal = new Intl.NumberFormat("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const round = (value: number) => Math.round(value * 10) / 10;

/** Reparte `people` según los pesos, corridos hacia el final (`tilt` positivo) o hacia el principio. */
const spread = (labels: readonly string[], weights: readonly number[], people: number, tilt: number) => {
  const tilted = weights.map((w, i) => w * (1 + tilt * ((2 * i) / Math.max(1, weights.length - 1) - 1)));
  const sum = tilted.reduce((a, b) => a + b, 0);
  const counts = tilted.map((w) => Math.floor((w / sum) * people));
  const biggest = counts.indexOf(Math.max(...counts));
  counts[biggest] = (counts[biggest] ?? 0) + people - counts.reduce((a, b) => a + b, 0);
  return labels.map((label, i) => optionOf(String(i), label, counts[i] ?? 0, people));
};

const optionOf = (id: string, label: string, count: number, people: number): KapiResultOption => {
  const percentage = round((count / people) * 100);
  return { id, label, count, percentage, percentageText: `${decimal.format(percentage)} %` };
};

const averageOf = (options: readonly KapiResultOption[], first = 1) => {
  const people = options.reduce((sum, option) => sum + option.count, 0);
  return options.reduce((sum, option, i) => sum + option.count * (i + first), 0) / people;
};

type Side = { people: number; tilt: number };
type Draft = Omit<KapiResultQuestion, "total" | "cut"> & {
  detail: (side: Side) => KapiResultDetail;
  /** El resultado del corte, cuando no sale de `detail`. */
  cut?: KapiResultDetail;
};

const AGREEMENT = [
  "Muy en desacuerdo",
  "En desacuerdo",
  "Ni una cosa ni la otra",
  "De acuerdo",
  "Muy de acuerdo"
];
const COMMENTS = [
  "Me gusta mucho venir a estudiar. El silencio del piso de arriba es lo mejor.",
  "Faltan enchufes en las mesas del fondo.",
  "Ojalá abrieran los domingos,\naunque sea a la mañana.",
  "El catálogo en línea a veces dice que un libro está y después no aparece en el estante.",
  "Todo muy bien, gracias.",
  "La sala infantil es hermosa, pero los sábados se llena y no queda lugar para sentarse con los más chicos.",
  "Más novelas gráficas, por favor.",
  "El personal siempre ayuda."
];
const absent = (reason: "minimum" | "no_answers" | "not_applicable", message: string): KapiResultDetail => ({
  kind: "absent",
  reason,
  message
});

const matrixRow = (id: string, label: string, weights: readonly number[], { people, tilt }: Side) => {
  const options = spread(AGREEMENT, weights, people, tilt);
  const average = averageOf(options);
  return { id, label, answers: people, options, average, averageText: decimal.format(average) };
};

const USE: Draft[] = [
  {
    id: "volveria",
    title: "¿Recomendarías la biblioteca?",
    detail: ({ people, tilt }) => ({ kind: "options", options: spread(["Sí", "No"], [85, 15], people, tilt) })
  },
  {
    id: "enteras",
    title: "¿Cómo te enteras de las actividades? Puedes elegir más de una opción",
    detail: ({ people, tilt }) => ({
      kind: "options",
      options: [
        optionOf(
          "cartel",
          "Por los carteles que ponen en la entrada y en las paradas de ómnibus del barrio",
          Math.round(people * (0.6 + tilt / 5)),
          people
        ),
        optionOf("redes", "Redes sociales", Math.round(people * (0.45 + tilt / 2)), people),
        optionOf("correo", "Correo", Math.round(people * (0.22 - tilt / 5)), people),
        optionOf("fax", "Fax", 0, people),
        optionOf("otro", "Otro", Math.round(people * 0.05), people)
      ],
      otherTexts: {
        items: ["Me cuenta mi vecina", "La radio del barrio"].slice(0, people > 100 ? 2 : 1),
        total: Math.round(people * 0.05)
      }
    })
  },
  {
    id: "conforme",
    title: "¿Qué tan conforme estás con el horario?",
    detail: ({ people, tilt }) => {
      const distribution = spread(
        ["1 · Nada", "2", "3", "4", "5 · Mucho"],
        [6, 10, 24, 36, 24],
        people,
        tilt
      );
      const average = averageOf(distribution);
      return { kind: "scale", distribution, average, averageText: decimal.format(average) };
    }
  },
  {
    id: "visitas",
    title: "¿Cuántas veces viniste en el último mes?",
    detail: ({ people, tilt }) => {
      // Un ítem por valor distinto: el corte trae sólo los que tiene.
      const visits = Array.from({ length: 29 }, (_, i) => i);
      const every = spread(
        visits.map(String),
        visits.map((i) => 1 / (i + 2)),
        people,
        tilt
      );
      const distribution = every.filter(({ count }) => count > 0);
      const average = averageOf(every, 0);
      return {
        kind: "number",
        distribution,
        average,
        averageText: decimal.format(average),
        minimum: Number(distribution[0]?.label),
        maximum: Number(distribution.at(-1)?.label)
      };
    }
  },
  {
    id: "desde",
    title: "¿Desde cuándo tienes el carné?",
    detail: ({ people, tilt }) => ({
      kind: "date",
      distribution: spread(["2023 o antes", "2024", "2025", "2026"], [48, 14, 17, 21], people, tilt)
    })
  }
];

const ROOMS: Draft[] = [
  {
    id: "aspectos",
    title: "¿Qué tan de acuerdo estás con estas frases sobre la sala?",
    detail: (side) => ({
      kind: "matrix",
      rows: [
        matrixRow("luz", "Tiene buena luz", [4, 8, 14, 40, 34], side),
        matrixRow(
          "silencio",
          "Se puede leer en silencio a cualquier hora del día",
          [18, 27, 20, 22, 13],
          side
        ),
        matrixRow("lugar", "Siempre encuentro lugar", [22, 30, 18, 20, 10], side)
      ]
    })
  },
  {
    id: "mejoras",
    title: "Ordena lo que mejorarías primero",
    detail: ({ people, tilt }) => ({
      kind: "ranking",
      items: [
        {
          id: "horario",
          label: "Abrir más horas",
          averageText: decimal.format(1.6 + tilt),
          first: Math.round(people * (0.55 - tilt / 2))
        },
        {
          id: "enchufes",
          label: "Más enchufes en las mesas",
          averageText: decimal.format(2.1 - tilt),
          first: Math.round(people * (0.27 + tilt / 2))
        },
        {
          id: "calefaccion",
          label: "Mejor calefacción",
          averageText: decimal.format(2.3),
          first: Math.round(people * 0.18)
        }
      ]
    })
  },
  {
    id: "puntaje",
    title: "Del 0 al 10, ¿qué puntaje le pones a cada servicio?",
    detail: ({ people, tilt }) => ({
      kind: "matrix",
      rows: ["Préstamo", "Talleres"].map((label, i) => ({
        id: String(i),
        label,
        answers: people,
        options: spread(
          Array.from({ length: 11 }, (_, point) => String(point)),
          [1, 1, 2, 3, 4, 8, 12, 18, 24, 16, 11 + i * 9],
          people,
          tilt
        ),
        averageText: decimal.format(7.2 + i / 2 + tilt)
      }))
    })
  },
  {
    id: "comentario",
    title: "¿Quieres contarnos algo más?",
    detail: ({ people }) => ({
      kind: "text",
      texts: people > 100 ? { items: COMMENTS, total: 61 } : { items: COMMENTS.slice(1, 4), total: 3 }
    })
  },
  {
    id: "taller",
    title: "¿Qué taller te gustaría repetir?",
    detail: () => absent("minimum", "Hay menos de 5 respuestas: no se muestra el detalle."),
    cut: absent("minimum", "Hay menos de 5 respuestas: no se muestra el detalle.")
  },
  {
    id: "infantil",
    title: "¿Usas la sala infantil?",
    detail: ({ people, tilt }) => ({
      kind: "options",
      options: spread(["Sí", "No"], [35, 65], people, tilt)
    }),
    cut: absent("not_applicable", "Esta pregunta no corresponde a este grupo.")
  },
  {
    id: "fichero",
    title: "¿Usas el fichero en papel?",
    previousVersionsOnly: true,
    detail: ({ people, tilt }) => ({
      kind: "options",
      options: spread(["Sí", "No"], [12, 88], Math.round(people / 2), tilt)
    }),
    cut: absent("no_answers", "Nadie de este grupo respondió esta pregunta.")
  }
];

/** Los resultados con un filtro, como los devolvería el servidor. */
export const resultsFor = (value: KapiResultFilterValue): KapiQuestionnaireResultsData => {
  const chosen = FILTERS.flatMap(
    ({ id, options }) => options.find((option) => option.value === value[id]) ?? []
  );
  const cut: Side | null =
    chosen.length === 0
      ? null
      : {
          people: Math.round(chosen.reduce((people, { share }) => people * share, TOTAL)),
          tilt: chosen.reduce((sum, { tilt }) => sum + tilt, 0) / chosen.length
        };
  const total: Side = { people: TOTAL, tilt: 0 };
  const answered = (side: Side, detail: KapiResultDetail): KapiResultDetail =>
    detail.kind === "absent" ? detail : { ...detail, answers: side.people };
  const question = ({ detail, cut: ownCut, ...rest }: Draft): KapiResultQuestion => ({
    ...rest,
    total: answered(total, detail(total)),
    cut:
      cut === null
        ? null
        : cut.people < MINIMUM
          ? absent("minimum", "Este grupo tiene menos de 5 respuestas: no se muestra el detalle.")
          : (ownCut ?? answered(cut, detail(cut)))
  });
  const counts = (side: Side, times: number, notApplicable: number): KapiResultSectionSide =>
    side.people < MINIMUM
      ? "hidden"
      : { answers: side.people * times, notApplicable: Math.round(side.people * notApplicable) };
  return {
    participation: {
      invited: 1240,
      responded: TOTAL,
      percentage: 14.8,
      percentageText: "14,8 % de las personas invitadas",
      answers: TOTAL + 7
    },
    minimum: MINIMUM,
    included: TOTAL,
    pending: 7,
    notice: "Los resultados se actualizan una vez por día. Las respuestas de hoy se suman mañana.",
    filters: FILTERS.map(({ id, label, options }) => ({
      id,
      label,
      options: options.map((option) => ({
        value: option.value,
        label: option.label,
        available: option.share > 0
      }))
    })),
    sections: [
      {
        id: "uso",
        title: "Cómo usas la biblioteca",
        total: counts(total, 1, 0),
        cut: cut && counts(cut, 1, 0),
        questions: USE.map(question)
      },
      {
        id: "salas",
        title: "Sobre cada sala",
        repeated: true,
        total: counts(total, 2, 0.12),
        cut: cut && counts(cut, 1, 0.1),
        questions: ROOMS.map(question)
      }
    ]
  };
};
