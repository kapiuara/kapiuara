/** Tonos de pill soportados por las clases `.kapi-pill--*`. */
export type Tone = "success" | "info" | "warning" | "danger" | "primary" | "muted";

export type Perspectiva = "participantes" | "agentes" | "campus";

export type Persona = {
  id: string;
  ini: string;
  nombre: string;
  dni: string;
  roles: ReadonlyArray<{ label: string; tone: Tone }>;
  especialidad: string;
  /** Especialidades adicionales ("+1"); vacío si no tiene. */
  extra: string;
  sede: string;
  estado: { label: string; tone: Tone };
};

export type Materia = { nombre: string; detalle: string };
export type Evaluación = { nombre: string; fecha: string; estado: string; tone: Tone };
export type Calificacion = { materia: string; nota: string; estado: string; tone: Tone };
export type Cursado = {
  id: string;
  materia: string;
  anio: string;
  seccion: string;
  horario: string;
  estado: string;
  tone: Tone;
};
export type MesaInscripcion = {
  id: string;
  materia: string;
  tipo: string;
  fecha: string;
  turno: string;
  estado: string;
  tone: Tone;
  accion: string;
  accionDanger: boolean;
};
export type Cuota = {
  concepto: string;
  vto: string;
  importe: string;
  estado: string;
  tone: Tone;
  accion: string;
};
export type Documento = { doc: string; estado: string; tone: Tone; fecha: string };
export type Evento = { fecha: string; texto: string; tone: Tone };
export type AnioPlan = {
  anio: string;
  materias: ReadonlyArray<{ nombre: string; estado: string; tone: Tone }>;
};

export type PersonaDetalle = {
  persona: Persona;
  email: string;
  ciudad: string;
  expediente: string;
  plan: string;
  avance: number;
  aprobadas: number;
  pendientes: number;
  promedio: string;
  vencimiento: { concepto: string; importe: string; fecha: string };
  especialidades: ReadonlyArray<{
    nombre: string;
    plan: string;
    sede: string;
    estado: string;
    tone: Tone;
    activa: boolean;
  }>;
  materiasEnCurso: ReadonlyArray<Materia>;
  proximasMesas: ReadonlyArray<Evaluación>;
  ultimasCalificaciones: ReadonlyArray<Calificacion>;
  ultimaActividad: ReadonlyArray<string>;
  cursado: ReadonlyArray<Cursado>;
  evaluaciones: ReadonlyArray<MesaInscripcion>;
  aranceles: {
    saldo: string;
    proxima: string;
    vence: string;
    plan: string;
    cuotas: ReadonlyArray<Cuota>;
  };
  documentacion: ReadonlyArray<Documento>;
  historial: ReadonlyArray<Evento>;
  planEstudio: ReadonlyArray<AnioPlan>;
};
