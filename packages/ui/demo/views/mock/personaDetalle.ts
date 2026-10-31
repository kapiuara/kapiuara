import type { Persona, PersonaDetalle } from "./types";

/** Plantilla de detalle (adaptada de ucugestionfront/views/v2/mock/especialidad.json). */
const slug = (nombre: string): string =>
  nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, ".");

/** Arma el detalle de una persona combinando sus datos del listado con la plantilla. */
export const getPersonaDetalle = (persona: Persona): PersonaDetalle => ({
  persona,
  email: `${slug(persona.nombre)}@example.com`,
  ciudad: persona.sede,
  expediente: persona.id.slice(-5),
  plan: "Plan 2019",
  avance: 64,
  aprobadas: 28,
  pendientes: 3,
  promedio: "7,8",
  vencimiento: { concepto: "Cuota octubre", importe: "$ 8.400", fecha: "10/10" },
  especialidades: [
    {
      nombre: persona.especialidad === "—" ? "Sin especialidad asignada" : persona.especialidad,
      plan: "Plan 2019",
      sede: persona.sede,
      estado: persona.estado.label,
      tone: persona.estado.tone,
      activa: true
    },
    ...(persona.extra
      ? [
          {
            nombre: "Lic. en Administración",
            plan: "Plan 2021",
            sede: persona.sede,
            estado: "Activo",
            tone: "success" as const,
            activa: false
          }
        ]
      : [])
  ],
  materiasEnCurso: [
    { nombre: "Legales Comercial", detalle: "Com. A · Lun 18:00 · Dr. Sosa" },
    { nombre: "Estadística", detalle: "Com. B · Mié 20:00 · Lic. Rodó" },
    { nombre: "Finanzas I", detalle: "Com. A · Vie 18:00 · Cra. Núñez" }
  ],
  proximasMesas: [
    { nombre: "Microeconomía", fecha: "14/11 · 19:00", estado: "Inscripto", tone: "success" },
    { nombre: "Contabilidad II", fecha: "18/11 · 18:00", estado: "Sin inscribir", tone: "warning" }
  ],
  ultimasCalificaciones: [
    { materia: "Microeconomía", nota: "7", estado: "Aprobada", tone: "success" },
    { materia: "Contabilidad I", nota: "9", estado: "Aprobada", tone: "success" },
    { materia: "Estadística", nota: "4", estado: "Recursa", tone: "danger" }
  ],
  ultimaActividad: [
    "Inscripción a Legales Comercial · 02/10",
    "Evaluación Microeconomía aprobado · 20/09",
    "Pago de cuota septiembre · 05/09",
    "Actualizó plan de pagos · 28/08"
  ],
  cursado: [
    {
      id: "dc",
      materia: "Legales Comercial",
      anio: "3º año · Anual",
      seccion: "Com. A",
      horario: "Lun 18:00",
      estado: "Activa",
      tone: "success"
    },
    {
      id: "es",
      materia: "Estadística",
      anio: "2º año · 2º cuat.",
      seccion: "Com. B",
      horario: "Mié 20:00",
      estado: "Activa",
      tone: "success"
    },
    {
      id: "f1",
      materia: "Finanzas I",
      anio: "3º año · Anual",
      seccion: "Com. A",
      horario: "Vie 18:00",
      estado: "Pendiente planilla",
      tone: "warning"
    },
    {
      id: "co",
      materia: "Costos",
      anio: "3º año · 2º cuat.",
      seccion: "Com. A",
      horario: "Mar 20:00",
      estado: "Activa",
      tone: "success"
    }
  ],
  evaluaciones: [
    {
      id: "m-micro",
      materia: "Microeconomía",
      tipo: "Final",
      fecha: "14/11",
      turno: "19:00",
      estado: "● Inscripto",
      tone: "success",
      accion: "Anular",
      accionDanger: true
    },
    {
      id: "m-cont2",
      materia: "Contabilidad II",
      tipo: "Final",
      fecha: "18/11",
      turno: "18:00",
      estado: "Sin inscribir",
      tone: "warning",
      accion: "Inscribir",
      accionDanger: false
    }
  ],
  aranceles: {
    saldo: "$ 0",
    proxima: "$ 8.400",
    vence: "10/10",
    plan: "12 cuotas",
    cuotas: [
      {
        concepto: "Cuota agosto",
        vto: "10/08",
        importe: "$ 8.400",
        estado: "● Pagada",
        tone: "success",
        accion: "Recibo"
      },
      {
        concepto: "Cuota septiembre",
        vto: "10/09",
        importe: "$ 8.400",
        estado: "● Pagada",
        tone: "success",
        accion: "Recibo"
      },
      {
        concepto: "Cuota octubre",
        vto: "10/10",
        importe: "$ 8.400",
        estado: "● Por vencer",
        tone: "warning",
        accion: "Pagar"
      },
      {
        concepto: "Cuota noviembre",
        vto: "10/11",
        importe: "$ 8.400",
        estado: "Pendiente",
        tone: "muted",
        accion: ""
      },
      {
        concepto: "Cuota diciembre",
        vto: "10/12",
        importe: "$ 8.400",
        estado: "Pendiente",
        tone: "muted",
        accion: ""
      }
    ]
  },
  documentacion: [
    { doc: "Documento de identidad", estado: "Presentado", tone: "success", fecha: "01/03/2026" },
    { doc: "Título secundario", estado: "Presentado", tone: "success", fecha: "01/03/2026" },
    { doc: "Foto carné", estado: "Presentado", tone: "success", fecha: "01/03/2026" },
    { doc: "Certificado de aptitud física", estado: "Pendiente", tone: "warning", fecha: "—" },
    { doc: "Partida de nacimiento", estado: "Observado", tone: "danger", fecha: "05/03/2026" }
  ],
  historial: [
    { fecha: "02/10/2026", texto: "Inscripción a Legales Comercial (Com. A)", tone: "primary" },
    { fecha: "20/09/2026", texto: "Aprobó Microeconomía · nota 7", tone: "success" },
    { fecha: "05/09/2026", texto: "Pago de cuota septiembre · $ 8.400", tone: "info" },
    { fecha: "28/08/2026", texto: "Recursa Estadística · nota 4", tone: "danger" },
    { fecha: "10/03/2026", texto: "Inicio de cursada 2026", tone: "muted" },
    { fecha: "15/02/2026", texto: "Reinscripción anual aprobada", tone: "primary" },
    { fecha: "12/12/2025", texto: "Aprobó Contabilidad I · nota 9", tone: "success" }
  ],
  planEstudio: [
    {
      anio: "1º año",
      materias: [
        { nombre: "Introducción a la Contabilidad", estado: "Aprobada", tone: "success" },
        { nombre: "Fundamentos I", estado: "Aprobada", tone: "success" },
        { nombre: "Legales I", estado: "Aprobada", tone: "success" }
      ]
    },
    {
      anio: "2º año",
      materias: [
        { nombre: "Contabilidad I", estado: "Aprobada", tone: "success" },
        { nombre: "Microeconomía", estado: "Aprobada", tone: "success" },
        { nombre: "Estadística", estado: "Recursa", tone: "danger" }
      ]
    },
    {
      anio: "3º año",
      materias: [
        { nombre: "Legales Comercial", estado: "En curso", tone: "info" },
        { nombre: "Finanzas I", estado: "En curso", tone: "info" },
        { nombre: "Costos", estado: "Pendiente", tone: "muted" },
        { nombre: "Auditoría", estado: "Bloqueada", tone: "warning" }
      ]
    }
  ]
});
