/** Tonos de pill soportados por las clases `.kapiuara-pill--*`. */
export type Tone = "success" | "info" | "warning" | "danger" | "primary" | "muted";

export type Perspectiva = "alumnos" | "agentes" | "campus";

export type Persona = {
  id: string;
  ini: string;
  nombre: string;
  dni: string;
  roles: ReadonlyArray<{ label: string; tone: Tone }>;
  carrera: string;
  /** Carreras adicionales ("+1"); vacío si no tiene. */
  extra: string;
  sede: string;
  estado: { label: string; tone: Tone };
};

export type Materia = { nombre: string; detalle: string };
export type Mesa = { nombre: string; fecha: string; estado: string; tone: Tone };
export type Calificacion = { materia: string; nota: string; estado: string; tone: Tone };
export type Cursado = {
  id: string;
  materia: string;
  anio: string;
  comision: string;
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
  legajo: string;
  plan: string;
  avance: number;
  aprobadas: number;
  pendientes: number;
  promedio: string;
  vencimiento: { concepto: string; importe: string; fecha: string };
  carreras: ReadonlyArray<{
    nombre: string;
    plan: string;
    sede: string;
    estado: string;
    tone: Tone;
    activa: boolean;
  }>;
  materiasEnCurso: ReadonlyArray<Materia>;
  proximasMesas: ReadonlyArray<Mesa>;
  ultimasCalificaciones: ReadonlyArray<Calificacion>;
  ultimaActividad: ReadonlyArray<string>;
  cursado: ReadonlyArray<Cursado>;
  mesas: ReadonlyArray<MesaInscripcion>;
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
