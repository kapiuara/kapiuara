import type { Persona, Perspectiva } from "./types";

/** Listado de personas (adaptado de ucugestionfront/views/v2/mock/personas.json). */
export const PERSONAS: ReadonlyArray<Persona> = [
  {
    id: "3998210",
    ini: "MD",
    nombre: "Marcos Díaz",
    dni: "3.998.210",
    roles: [
      { label: "Participante", tone: "success" },
      { label: "Agente", tone: "info" }
    ],
    especialidad: "Administración",
    extra: "+1",
    sede: "Salto",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "4102556",
    ini: "AG",
    nombre: "Ana Gómez",
    dni: "4.102.556",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Cumplimiento",
    extra: "",
    sede: "Montevideo",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "3880741",
    ini: "LP",
    nombre: "Luis Pérez",
    dni: "3.880.741",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Tec. de Sistemas",
    extra: "",
    sede: "Salto",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "4221903",
    ini: "CR",
    nombre: "Carla Rodríguez",
    dni: "4.221.903",
    roles: [
      { label: "Participante", tone: "success" },
      { label: "Agente", tone: "info" }
    ],
    especialidad: "Atención",
    extra: "",
    sede: "Montevideo",
    estado: { label: "Finalizado", tone: "info" }
  },
  {
    id: "3712088",
    ini: "JF",
    nombre: "Julián Fernández",
    dni: "3.712.088",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Operaciones",
    extra: "+2",
    sede: "Salto",
    estado: { label: "Suspendido", tone: "warning" }
  },
  {
    id: "4509117",
    ini: "MS",
    nombre: "María Sosa",
    dni: "4.509.117",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Notariado",
    extra: "",
    sede: "Montevideo",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "3654220",
    ini: "RB",
    nombre: "Rodrigo Benítez",
    dni: "3.654.220",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Arquitectura",
    extra: "",
    sede: "Maldonado",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "4880019",
    ini: "VC",
    nombre: "Valentina Castro",
    dni: "4.880.019",
    roles: [
      { label: "Participante", tone: "success" },
      { label: "Agente", tone: "info" }
    ],
    especialidad: "Odontología",
    extra: "+1",
    sede: "Montevideo",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "3920774",
    ini: "NF",
    nombre: "Nicolás Fontana",
    dni: "3.920.774",
    roles: [{ label: "Agente", tone: "info" }],
    especialidad: "—",
    extra: "",
    sede: "Salto",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "4330651",
    ini: "LM",
    nombre: "Lucía Méndez",
    dni: "4.330.651",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Nutrición",
    extra: "",
    sede: "Montevideo",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "3771402",
    ini: "DP",
    nombre: "Diego Píriz",
    dni: "3.771.402",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Veterinaria",
    extra: "",
    sede: "Salto",
    estado: { label: "Baja", tone: "danger" }
  },
  {
    id: "4665310",
    ini: "FA",
    nombre: "Florencia Acosta",
    dni: "4.665.310",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Cumplimiento",
    extra: "",
    sede: "Punta del Este",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "3540998",
    ini: "GS",
    nombre: "Gastón Silva",
    dni: "3.540.998",
    roles: [
      { label: "Participante", tone: "success" },
      { label: "Agente", tone: "info" }
    ],
    especialidad: "Administración",
    extra: "",
    sede: "Salto",
    estado: { label: "Finalizado", tone: "info" }
  },
  {
    id: "4991223",
    ini: "PB",
    nombre: "Paula Barrios",
    dni: "4.991.223",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Atención",
    extra: "+1",
    sede: "Montevideo",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "4118760",
    ini: "ER",
    nombre: "Emilia Rossi",
    dni: "4.118.760",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Operaciones",
    extra: "",
    sede: "Montevideo",
    estado: { label: "Suspendido", tone: "warning" }
  },
  {
    id: "3829015",
    ini: "TC",
    nombre: "Tomás Cabrera",
    dni: "3.829.015",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Tec. de Sistemas",
    extra: "",
    sede: "Salto",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "4450337",
    ini: "SA",
    nombre: "Sofía Álvarez",
    dni: "4.450.337",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Arquitectura",
    extra: "+2",
    sede: "Maldonado",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "3690481",
    ini: "MF",
    nombre: "Martín Figueroa",
    dni: "3.690.481",
    roles: [{ label: "Agente", tone: "info" }],
    especialidad: "—",
    extra: "",
    sede: "Melo",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "4773902",
    ini: "CL",
    nombre: "Camila López",
    dni: "4.773.902",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Notariado",
    extra: "",
    sede: "Montevideo",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "3560714",
    ini: "HR",
    nombre: "Hernán Ramos",
    dni: "3.560.714",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Odontología",
    extra: "",
    sede: "Salto",
    estado: { label: "Finalizado", tone: "info" }
  },
  {
    id: "4902158",
    ini: "AB",
    nombre: "Agustina Bentancor",
    dni: "4.902.158",
    roles: [
      { label: "Participante", tone: "success" },
      { label: "Agente", tone: "info" }
    ],
    especialidad: "Nutrición",
    extra: "+1",
    sede: "Montevideo",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "3815260",
    ini: "FP",
    nombre: "Federico Paz",
    dni: "3.815.260",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Administración",
    extra: "",
    sede: "Salto",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "4207449",
    ini: "MM",
    nombre: "Micaela Moreira",
    dni: "4.207.449",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Veterinaria",
    extra: "",
    sede: "Melo",
    estado: { label: "Activo", tone: "success" }
  },
  {
    id: "3733901",
    ini: "JA",
    nombre: "Joaquín Arce",
    dni: "3.733.901",
    roles: [{ label: "Participante", tone: "success" }],
    especialidad: "Cumplimiento",
    extra: "+1",
    sede: "Punta del Este",
    estado: { label: "Suspendido", tone: "warning" }
  }
];

export const PERSPECTIVAS: ReadonlyArray<{ id: Perspectiva; label: string; rol: string; total: number }> = [
  { id: "participantes", label: "Participantes", rol: "Participante", total: 4760 },
  { id: "agentes", label: "Agentes", rol: "Agente", total: 210 },
  { id: "campus", label: "Campus", rol: "", total: 32 }
];

export const getPersona = (id: string): Persona | undefined => PERSONAS.find((p) => p.id === id);
