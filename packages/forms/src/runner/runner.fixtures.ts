// Cuestionarios de prueba del recorrido. Contenido inventado y neutro.
import type { KapiFormLists, KapiQuestionnaire } from "../model";

/** Tres secciones: una pregunta condicional, una sección condicional con un texto armado y un consentimiento. */
export const WALK: KapiQuestionnaire = {
  schemaVersion: 1,
  id: "recorrido",
  title: "Encuesta de uso",
  description: "Queremos saber cómo usas el servicio.",
  sections: [
    {
      id: "datos",
      title: "Tus datos",
      description: "Para empezar.",
      questions: [
        { id: "nombre", type: "short_text", title: "¿Cómo te llamas?", required: true },
        { id: "usa", type: "yes_no", title: "¿Usas el servicio?", required: true },
        {
          id: "frecuencia",
          type: "single_choice",
          title: "{{nombre}}, ¿con qué frecuencia?",
          visibleIf: { combine: "all", conditions: [{ question: "usa", operator: "is", value: "yes" }] },
          options: [
            { id: "diario", label: "Todos los días" },
            { id: "semanal", label: "Todas las semanas" }
          ]
        }
      ]
    },
    {
      id: "detalle",
      title: "Detalle",
      visibleIf: { combine: "all", conditions: [{ question: "usa", operator: "is", value: "yes" }] },
      questions: [
        { id: "aviso", type: "info", title: "Lo que sigue es opcional." },
        { id: "comentario", type: "long_text", title: "{{nombre}}, cuéntanos más" }
      ]
    },
    {
      id: "cierre",
      title: "Cierre",
      questions: [
        {
          id: "acepta",
          type: "consent",
          title: "Consentimiento",
          statement: "Acepto que mis respuestas se usen para mejorar el servicio.",
          required: true
        }
      ]
    }
  ]
};

/** Una sección que se repite por área, con la salida «no corresponde». */
export const REPEATED: KapiQuestionnaire = {
  schemaVersion: 1,
  id: "areas",
  title: "Encuesta por área",
  sections: [
    {
      id: "por_area",
      title: "Área {{element.label}}",
      repeatFor: { list: "areas", allowNotApplicable: true },
      questions: [
        {
          id: "nota",
          type: "scale",
          title: "¿Qué nota le pones a {{element.label}}?",
          required: true,
          from: 1,
          to: 5
        }
      ]
    }
  ]
};

export const AREAS: KapiFormLists = {
  areas: [
    { id: "ventas", label: "Ventas" },
    { id: "compras", label: "Compras" }
  ]
};

/** Una pregunta con las opciones mezcladas y una sección con las preguntas mezcladas. */
export const SHUFFLED: KapiQuestionnaire = {
  schemaVersion: 1,
  id: "mezcla",
  title: "Preferencias",
  sections: [
    {
      id: "gustos",
      title: "Gustos",
      questions: [
        {
          id: "color",
          type: "single_choice",
          title: "¿Qué color prefieres?",
          shuffleOptions: true,
          other: true,
          options: ["Rojo", "Verde", "Azul", "Amarillo", "Violeta", "Naranja", "Celeste", "Gris"].map(
            (label) => ({ id: label.toLowerCase(), label })
          )
        }
      ]
    }
  ]
};

/** Una pregunta de archivo. */
export const WITH_FILE: KapiQuestionnaire = {
  schemaVersion: 1,
  id: "archivo",
  title: "Documentación",
  sections: [
    {
      id: "adjuntos",
      title: "Adjuntos",
      questions: [{ id: "comprobante", type: "file", title: "Adjunta el comprobante", maxSizeMb: 2 }]
    }
  ]
};
