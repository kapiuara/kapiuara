/**
 * Datos del panel responsable. Inventados, con la forma de las vistas reales de gestión académica:
 * un curso tiene secciones y cada sección su cupo y sus inscriptos; una designación tiene
 * cargo, dedicación, período y estado; una evaluación tiene fecha, llamado y sala.
 *
 * Deterministas a propósito (fechas fijas, sin `Date.now()` ni azar): la regresión visual compara
 * píxeles y un dato que cambia con el reloj rompería la captura todos los días.
 */

export type ComisionEstado = "abierta" | "completa" | "cerrada";

export type Seccion = {
  id: string;
  nombre: string;
  turno: "Mañana" | "Tarde" | "Noche";
  sala: string;
  dia: string;
  inscriptos: number;
  cupo: number;
  estado: ComisionEstado;
};

export type Curso = {
  id: string;
  codigo: string;
  materia: string;
  especialidad: string;
  anio: number;
  período: 1 | 2;
  secciones: Seccion[];
};

export type Designacion = {
  id: string;
  cargo: string;
  dedicacion: "Simple" | "Semiexclusiva" | "Exclusiva";
  materia: string;
  desde: string;
  hasta: string;
  estado: "vigente" | "por vencer" | "vencida";
  resolucion: string;
};

export type Evaluación = {
  id: string;
  materia: string;
  fecha: string;
  llamado: "1.º" | "2.º";
  sala: string;
  inscriptos: number;
  rol: "Presidente" | "Vocal";
};

export const RESPONSABLE = {
  nombre: "Laura Beltrán",
  iniciales: "LB",
  cargo: "Responsable Adjunta",
  expediente: "D-4821",
  división: "División de Tecnología"
};

export const CURSOS: Curso[] = [
  {
    id: "mat-2",
    codigo: "TEC-212",
    materia: "Análisis de Datos",
    especialidad: "Tecnología de la Información",
    anio: 2026,
    período: 1,
    secciones: [
      {
        id: "c-a",
        nombre: "Sección A",
        turno: "Mañana",
        sala: "Sala 204",
        dia: "Lunes y miércoles, 8:00",
        inscriptos: 38,
        cupo: 40,
        estado: "abierta"
      },
      {
        id: "c-b",
        nombre: "Sección B",
        turno: "Noche",
        sala: "Sala 108",
        dia: "Martes y jueves, 19:00",
        inscriptos: 40,
        cupo: 40,
        estado: "completa"
      }
    ]
  },
  {
    id: "algo-1",
    codigo: "TEC-134",
    materia: "Gestión de Procesos y Datos",
    especialidad: "Tecnología de la Información",
    anio: 2026,
    período: 1,
    secciones: [
      {
        id: "c-u",
        nombre: "Sección única",
        turno: "Tarde",
        sala: "Laboratorio 3",
        dia: "Viernes, 14:00",
        inscriptos: 26,
        cupo: 30,
        estado: "abierta"
      }
    ]
  },
  {
    id: "bd-1",
    codigo: "TEC-241",
    materia: "Bases de Datos",
    especialidad: "Especialización en Sistemas",
    anio: 2025,
    período: 2,
    secciones: [
      {
        id: "c-c",
        nombre: "Sección C",
        turno: "Noche",
        sala: "Sala 301",
        dia: "Lunes, 20:00",
        inscriptos: 31,
        cupo: 35,
        estado: "cerrada"
      }
    ]
  }
];

export const DESIGNACIONES: Designacion[] = [
  {
    id: "d-1",
    cargo: "Responsable Adjunta",
    dedicacion: "Semiexclusiva",
    materia: "Análisis de Datos",
    desde: "2024-03-01",
    hasta: "2027-02-28",
    estado: "vigente",
    resolucion: "RES-CD 142/24"
  },
  {
    id: "d-2",
    cargo: "Coordinadora de Área",
    dedicacion: "Simple",
    materia: "Gestión de Procesos y Datos",
    desde: "2023-03-01",
    hasta: "2026-02-28",
    estado: "por vencer",
    resolucion: "RES-CD 087/23"
  },
  {
    id: "d-3",
    cargo: "Asistente",
    dedicacion: "Simple",
    materia: "Bases de Datos",
    desde: "2021-08-01",
    hasta: "2024-07-31",
    estado: "vencida",
    resolucion: "RES-CD 311/21"
  }
];

export const EVALUACIONES: Evaluación[] = [
  {
    id: "m-1",
    materia: "Análisis de Datos",
    fecha: "2026-12-03",
    llamado: "1.º",
    sala: "Sala 204",
    inscriptos: 22,
    rol: "Presidente"
  },
  {
    id: "m-2",
    materia: "Gestión de Procesos y Datos",
    fecha: "2026-12-10",
    llamado: "1.º",
    sala: "Laboratorio 3",
    inscriptos: 14,
    rol: "Vocal"
  },
  {
    id: "m-3",
    materia: "Análisis de Datos",
    fecha: "2026-12-17",
    llamado: "2.º",
    sala: "Sala 204",
    inscriptos: 9,
    rol: "Presidente"
  }
];

/** Participantes inscriptos sumando todas las secciones de todos los cursos. */
export const totalInscriptos = (cursos: Curso[] = CURSOS): number =>
  cursos.reduce((all, c) => all + c.secciones.reduce((n, com) => n + com.inscriptos, 0), 0);

/** Secciones sin lugar: las que llegaron al cupo. */
export const comisionesCompletas = (cursos: Curso[] = CURSOS): number =>
  cursos.reduce((n, c) => n + c.secciones.filter((com) => com.inscriptos >= com.cupo).length, 0);

/** Lo que el panel marca como pendiente: designaciones que hay que renovar. */
export const designacionesPorVencer = (lista: Designacion[] = DESIGNACIONES): Designacion[] =>
  lista.filter((d) => d.estado === "por vencer");
