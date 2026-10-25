/**
 * Datos del panel docente. Inventados, con la forma de las vistas reales de gestión académica:
 * una cátedra tiene comisiones y cada comisión su cupo y sus inscriptos; una designación tiene
 * cargo, dedicación, período y estado; una mesa de examen tiene fecha, llamado y aula.
 *
 * Deterministas a propósito (fechas fijas, sin `Date.now()` ni azar): la regresión visual compara
 * píxeles y un dato que cambia con el reloj rompería la captura todos los días.
 */

export type ComisionEstado = "abierta" | "completa" | "cerrada";

export type Comision = {
  id: string;
  nombre: string;
  turno: "Mañana" | "Tarde" | "Noche";
  aula: string;
  dia: string;
  inscriptos: number;
  cupo: number;
  estado: ComisionEstado;
};

export type Catedra = {
  id: string;
  codigo: string;
  materia: string;
  carrera: string;
  anio: number;
  semestre: 1 | 2;
  comisiones: Comision[];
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

export type Mesa = {
  id: string;
  materia: string;
  fecha: string;
  llamado: "1.º" | "2.º";
  aula: string;
  inscriptos: number;
  rol: "Presidente" | "Vocal";
};

export const DOCENTE = {
  nombre: "Laura Beltrán",
  iniciales: "LB",
  cargo: "Profesora Adjunta",
  legajo: "D-4821",
  facultad: "Facultad de Ingeniería y Tecnologías"
};

export const CATEDRAS: Catedra[] = [
  {
    id: "mat-2",
    codigo: "ING-212",
    materia: "Matemática Discreta",
    carrera: "Ingeniería en Informática",
    anio: 2026,
    semestre: 1,
    comisiones: [
      {
        id: "c-a",
        nombre: "Comisión A",
        turno: "Mañana",
        aula: "Aula 204",
        dia: "Lunes y miércoles, 8:00",
        inscriptos: 38,
        cupo: 40,
        estado: "abierta"
      },
      {
        id: "c-b",
        nombre: "Comisión B",
        turno: "Noche",
        aula: "Aula 108",
        dia: "Martes y jueves, 19:00",
        inscriptos: 40,
        cupo: 40,
        estado: "completa"
      }
    ]
  },
  {
    id: "algo-1",
    codigo: "ING-134",
    materia: "Algoritmos y Estructuras de Datos",
    carrera: "Ingeniería en Informática",
    anio: 2026,
    semestre: 1,
    comisiones: [
      {
        id: "c-u",
        nombre: "Comisión única",
        turno: "Tarde",
        aula: "Laboratorio 3",
        dia: "Viernes, 14:00",
        inscriptos: 26,
        cupo: 30,
        estado: "abierta"
      }
    ]
  },
  {
    id: "bd-1",
    codigo: "ING-241",
    materia: "Bases de Datos",
    carrera: "Licenciatura en Sistemas",
    anio: 2025,
    semestre: 2,
    comisiones: [
      {
        id: "c-c",
        nombre: "Comisión C",
        turno: "Noche",
        aula: "Aula 301",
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
    cargo: "Profesora Adjunta",
    dedicacion: "Semiexclusiva",
    materia: "Matemática Discreta",
    desde: "2024-03-01",
    hasta: "2027-02-28",
    estado: "vigente",
    resolucion: "RES-CD 142/24"
  },
  {
    id: "d-2",
    cargo: "Jefa de Trabajos Prácticos",
    dedicacion: "Simple",
    materia: "Algoritmos y Estructuras de Datos",
    desde: "2023-03-01",
    hasta: "2026-02-28",
    estado: "por vencer",
    resolucion: "RES-CD 087/23"
  },
  {
    id: "d-3",
    cargo: "Ayudante de Primera",
    dedicacion: "Simple",
    materia: "Bases de Datos",
    desde: "2021-08-01",
    hasta: "2024-07-31",
    estado: "vencida",
    resolucion: "RES-CD 311/21"
  }
];

export const MESAS: Mesa[] = [
  {
    id: "m-1",
    materia: "Matemática Discreta",
    fecha: "2026-12-03",
    llamado: "1.º",
    aula: "Aula 204",
    inscriptos: 22,
    rol: "Presidente"
  },
  {
    id: "m-2",
    materia: "Algoritmos y Estructuras de Datos",
    fecha: "2026-12-10",
    llamado: "1.º",
    aula: "Laboratorio 3",
    inscriptos: 14,
    rol: "Vocal"
  },
  {
    id: "m-3",
    materia: "Matemática Discreta",
    fecha: "2026-12-17",
    llamado: "2.º",
    aula: "Aula 204",
    inscriptos: 9,
    rol: "Presidente"
  }
];

/** Alumnos inscriptos sumando todas las comisiones de todas las cátedras. */
export const totalInscriptos = (catedras: Catedra[] = CATEDRAS): number =>
  catedras.reduce((all, c) => all + c.comisiones.reduce((n, com) => n + com.inscriptos, 0), 0);

/** Comisiones sin lugar: las que llegaron al cupo. */
export const comisionesCompletas = (catedras: Catedra[] = CATEDRAS): number =>
  catedras.reduce((n, c) => n + c.comisiones.filter((com) => com.inscriptos >= com.cupo).length, 0);

/** Lo que el panel marca como pendiente: designaciones que hay que renovar. */
export const designacionesPorVencer = (lista: Designacion[] = DESIGNACIONES): Designacion[] =>
  lista.filter((d) => d.estado === "por vencer");
