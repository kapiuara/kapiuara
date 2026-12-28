// El cuestionario del demo: todos los tipos de pregunta, una sección condicional, una sección que
// se repite y textos armados con respuestas anteriores. Contenido inventado.
import type { KapiFormLists, KapiQuestionnaire } from "@kapiuara/forms";

export const DEMO_QUESTIONNAIRE: KapiQuestionnaire = {
  schemaVersion: 1,
  id: "biblioteca-demo",
  title: "Encuesta de la biblioteca",
  description:
    "Queremos saber cómo usas la biblioteca para decidir qué mejorar el año que viene.\nNo hay respuestas correctas.",
  sections: [
    {
      id: "sobre_ti",
      title: "Sobre ti",
      description: "Unos datos para ubicar tus respuestas.",
      questions: [
        {
          id: "intro",
          type: "info",
          title: "Puedes dejar la encuesta y seguir después",
          help: "Tus respuestas se guardan en este navegador mientras avanzas."
        },
        {
          id: "nombre",
          type: "short_text",
          title: "¿Cómo quieres que te llamemos?",
          help: "Lo usamos sólo para dirigirnos a ti en las preguntas.",
          required: true
        },
        { id: "nacimiento", type: "date", title: "¿Cuándo naciste?", min: "1920-01-01", max: "2020-12-31" },
        {
          id: "visitas",
          type: "number",
          title: "¿Cuántas veces viniste el mes pasado?",
          min: 0,
          max: 60,
          required: true
        },
        { id: "socio", type: "yes_no", title: "¿Eres socio de la biblioteca?", required: true },
        {
          id: "barrio",
          type: "single_choice",
          title: "¿En qué zona vives?",
          presentation: "dropdown",
          other: true,
          otherLabel: "Otra zona",
          options: [
            { id: "centro", label: "Centro" },
            { id: "norte", label: "Norte" },
            { id: "sur", label: "Sur" },
            { id: "ribera", label: "Ribera" }
          ]
        }
      ]
    },
    {
      id: "uso",
      title: "Cómo usas la biblioteca",
      questions: [
        {
          id: "frecuencia",
          type: "single_choice",
          title: "{{nombre}}, ¿con qué frecuencia vienes?",
          required: true,
          shuffleOptions: true,
          other: true,
          options: [
            { id: "semanal", label: "Todas las semanas" },
            { id: "mensual", label: "Una o dos veces por mes" },
            { id: "ocasional", label: "Cada tanto" },
            { id: "nunca", label: "Casi nunca", fixed: true }
          ]
        },
        {
          id: "motivos",
          type: "multiple_choice",
          title: "¿Para qué vienes?",
          help: "Elige las dos que más te representan.",
          min: 1,
          max: 2,
          options: [
            { id: "leer", label: "Leer en sala" },
            { id: "prestamo", label: "Llevarme libros" },
            { id: "estudiar", label: "Estudiar" },
            { id: "talleres", label: "Ir a un taller" }
          ]
        },
        {
          id: "comentario",
          type: "long_text",
          title: "{{nombre}}, ¿qué te gustaría encontrar la próxima vez?"
        }
      ]
    },
    {
      id: "socios",
      title: "Sólo para socios",
      description: "Esta parte aparece porque dijiste que eres socio.",
      visibleIf: { combine: "all", conditions: [{ question: "socio", operator: "is", value: "yes" }] },
      questions: [
        {
          id: "recomendar",
          type: "scale",
          preset: "nps",
          from: 0,
          to: 10,
          title: "¿Qué tan probable es que recomiendes hacerse socio?",
          required: true
        },
        {
          id: "acuerdo",
          type: "scale",
          preset: "likert5",
          from: 1,
          to: 5,
          title: "«La cuota de socio vale lo que cuesta»"
        },
        {
          id: "servicios",
          type: "matrix",
          title: "¿Cómo calificas cada servicio?",
          required: true,
          rows: [
            { id: "prestamos", label: "Préstamo de libros" },
            { id: "sala", label: "Sala de lectura" },
            { id: "wifi", label: "Conexión a internet" }
          ],
          options: [
            { id: "malo", label: "Malo" },
            { id: "regular", label: "Regular" },
            { id: "bueno", label: "Bueno" },
            { id: "no_uso", label: "No lo uso" }
          ]
        },
        {
          id: "atencion",
          type: "matrix",
          title: "¿Cómo fue la atención en cada turno?",
          help: "De 1 (muy mala) a 5 (muy buena).",
          rows: [
            { id: "manana", label: "A la mañana" },
            { id: "tarde", label: "A la tarde" },
            { id: "sabado", label: "Los sábados" }
          ],
          scale: { from: 1, to: 5, fromLabel: "Muy mala", toLabel: "Muy buena" }
        },
        {
          id: "prioridades",
          type: "ranking",
          title: "Ordena estas mejoras, de la más a la menos importante",
          options: [
            { id: "horario", label: "Abrir más horas" },
            { id: "libros", label: "Comprar más libros" },
            { id: "sillas", label: "Renovar las sillas" }
          ]
        },
        {
          id: "presupuesto",
          type: "constant_sum",
          title: "Si tuvieras 100 puntos de presupuesto, ¿cómo los repartirías?",
          total: 100,
          options: [
            { id: "libros", label: "Libros" },
            { id: "edificio", label: "Edificio" },
            { id: "actividades", label: "Actividades" }
          ]
        },
        {
          id: "carnet",
          type: "file",
          title: "Si quieres renovar el carnet, adjunta una foto",
          accept: ["image/*", ".pdf"],
          maxSizeMb: 2
        }
      ]
    },
    {
      id: "por_sala",
      title: "Sala {{element.label}}",
      description: "Una pregunta por cada sala de la biblioteca.",
      repeatFor: { list: "salas", allowNotApplicable: true, notApplicableLabel: "No conozco esta sala" },
      questions: [
        {
          id: "comodidad",
          type: "scale",
          from: 1,
          to: 5,
          fromLabel: "Incómoda",
          toLabel: "Muy cómoda",
          title: "¿Qué tan cómoda te resulta la sala {{element.label}}?",
          required: true
        },
        { id: "mejora", type: "short_text", title: "¿Qué le cambiarías a la sala {{element.label}}?" }
      ]
    },
    {
      id: "por_taller",
      title: "Taller {{element.label}}",
      description: "Los talleres de cada sala se preguntan después de ella.",
      repeatFor: { list: "talleres", within: { section: "por_sala", key: "sala" } },
      questions: [{ id: "volverias", type: "yes_no", title: "¿Volverías al taller {{element.label}}?" }]
    },
    {
      id: "cierre",
      title: "Para terminar",
      questions: [
        {
          id: "acepta",
          type: "consent",
          title: "Uso de tus respuestas",
          statement:
            "Acepto que mis respuestas se usen, sin mi nombre, para el informe anual de la biblioteca.",
          required: true
        }
      ]
    }
  ]
};

export const DEMO_LISTS: KapiFormLists = {
  salas: [
    { id: "infantil", label: "Infantil" },
    { id: "silenciosa", label: "Silenciosa" }
  ],
  talleres: [
    { id: "cuentos", label: "Cuentos", context: { sala: "infantil" } },
    { id: "dibujo", label: "Dibujo", context: { sala: "infantil" } }
  ]
};
