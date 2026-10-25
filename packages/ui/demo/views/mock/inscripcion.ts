/**
 * Catálogos de la inscripción de un aspirante. Inventados, con la forma de las vistas reales:
 * una carrera tiene sede, modalidad y turnos posibles; la documentación es una lista de piezas
 * que el aspirante va marcando como entregadas.
 */

export type Carrera = {
  id: string;
  nombre: string;
  facultad: string;
  sedes: string[];
  turnos: string[];
  arancel: number;
};

export const CARRERAS: Carrera[] = [
  {
    id: "informatica",
    nombre: "Ingeniería en Informática",
    facultad: "Ingeniería y Tecnologías",
    sedes: ["Central", "Punta del Este"],
    turnos: ["Mañana", "Noche"],
    arancel: 48500
  },
  {
    id: "sistemas",
    nombre: "Licenciatura en Sistemas",
    facultad: "Ingeniería y Tecnologías",
    sedes: ["Central"],
    turnos: ["Noche"],
    arancel: 41200
  },
  {
    id: "psicologia",
    nombre: "Licenciatura en Psicología",
    facultad: "Ciencias Humanas",
    sedes: ["Central", "Salto"],
    turnos: ["Mañana", "Tarde"],
    arancel: 39800
  }
];

export const MODALIDADES = ["Presencial", "Semipresencial"] as const;
export type Modalidad = (typeof MODALIDADES)[number];

/** Piezas que pide la secretaría; el aspirante marca las que ya tiene. */
export const DOCUMENTACION = [
  "Cédula de identidad",
  "Certificado de bachillerato",
  "Partida de nacimiento",
  "Foto carné",
  "Certificado médico"
];

export const getCarrera = (id: string): Carrera | undefined => CARRERAS.find((c) => c.id === id);

/** Lo que paga al inscribirse: la matrícula es un porcentaje del arancel de la carrera. */
export const matricula = (carrera: Carrera): number => Math.round(carrera.arancel * 0.3);
