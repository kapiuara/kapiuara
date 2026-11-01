/* Mock de un sistema de trámites: tipos, circuitos de estados, áreas y ~32 trámites deterministas.
   Nada depende del reloj real: todas las fechas salen de `TRAMITES_NOW`. */
import type { KapiBadgeVariant } from "@kapiuara/ui";
import { formatDayNumeric } from "../isoDate";

/** "Ahora" fijo del demo: fechas relativas y demoras salen iguales en cada corrida. */
export const TRAMITES_NOW = new Date(2026, 9, 21, 10, 0);

const DAY = 86_400_000;
export const daysAgo = (days: number, hours = 0): Date =>
  new Date(TRAMITES_NOW.getTime() - days * DAY - hours * 3_600_000);

export type TipoId = "CERT" | "EQUIV" | "LIC" | "PLANILLA";
export type Categoria = "Académico" | "Administrativo";
export type Rol = "revisor" | "firmante" | "administracion";
export type EstadoTone = KapiBadgeVariant;

export const ROL_LABEL: Record<Rol, string> = {
  revisor: "Revisor",
  firmante: "Firmante",
  administracion: "Administración"
};

export const AREAS = [
  "Evaluación de Entradas",
  "Administración",
  "Administración Central",
  "Control Académico",
  "Educación a Distancia",
  "Secretaría",
  "Archivo",
  "Decanato"
] as const;
export type Area = (typeof AREAS)[number];

export const ESPECIALIDADES = [
  "Cumplimiento",
  "Administración",
  "Lic. en Administración",
  "Lic. en Atención",
  "Tecnología de Sistemas de Información",
  "Lic. en Enfermería"
] as const;

export type EstadoOutcome = "approved" | "rejected";

export type EstadoDef = {
  id: string;
  label: string;
  tone: EstadoTone;
  /** Días que puede estar en este estado antes de considerarse demorado. */
  plazoDias?: number;
  /** Estado terminal (no admite más transiciones). */
  final?: boolean;
  /**
   * Resultado de un estado final: `approved` (emitido, resuelta…) firma lo pendiente al llegar;
   * `rejected` (rechazado, denegada, desistida) deja las firmas sin firmar.
   */
  outcome?: EstadoOutcome;
  /** Área donde suele estar el trámite en este estado. */
  area: Area;
  /** Qué tiene que hacer quien lo tiene asignado ("Revisar y emitir"). */
  accion?: string;
};

export type Transicion = {
  to: string;
  label: string;
  variant: "primary" | "success" | "danger" | "warning";
  /** Pide motivo (rechazos, devoluciones). */
  motivo?: boolean;
};

export type TipoDef = {
  id: TipoId;
  nombre: string;
  descripcion: string;
  categoria: Categoria;
  estados: EstadoDef[];
  /** Camino feliz, en orden (los pasos del circuito). */
  camino: string[];
  transiciones: Record<string, Transicion[]>;
};

export const TIPOS: Record<TipoId, TipoDef> = {
  CERT: {
    id: "CERT",
    nombre: "Solicitud de Certificado de Participante Regular",
    descripcion: "Constancia de participante regular para trabajo, obra social, beca o ANSES.",
    categoria: "Académico",
    camino: ["pendiente", "en_proceso", "emitido"],
    estados: [
      {
        id: "pendiente",
        label: "Pendiente",
        tone: "warning",
        plazoDias: 3,
        area: "Evaluación de Entradas",
        accion: "Revisar y tomar"
      },
      {
        id: "en_proceso",
        label: "En proceso",
        tone: "info",
        plazoDias: 5,
        area: "Administración",
        accion: "Revisar y emitir"
      },
      { id: "emitido", label: "Emitido", tone: "success", final: true, outcome: "approved", area: "Archivo" },
      {
        id: "rechazado",
        label: "Rechazado",
        tone: "danger",
        final: true,
        outcome: "rejected",
        area: "Archivo"
      }
    ],
    transiciones: {
      pendiente: [
        { to: "en_proceso", label: "Pasar a En proceso", variant: "primary" },
        { to: "rechazado", label: "Rechazar", variant: "danger", motivo: true }
      ],
      en_proceso: [
        { to: "emitido", label: "Emitir certificado", variant: "success" },
        { to: "rechazado", label: "Rechazar", variant: "danger", motivo: true }
      ]
    }
  },
  EQUIV: {
    id: "EQUIV",
    nombre: "Solicitud de Equivalencias",
    descripcion: "Reconocimiento de materias aprobadas en otra institución o especialidad.",
    categoria: "Académico",
    camino: ["presentada", "en_analisis", "con_dictamen", "resuelta"],
    estados: [
      {
        id: "presentada",
        label: "Presentada",
        tone: "warning",
        plazoDias: 5,
        area: "Evaluación de Entradas",
        accion: "Revisar documentación"
      },
      {
        id: "en_analisis",
        label: "En análisis",
        tone: "info",
        plazoDias: 15,
        area: "Control Académico",
        accion: "Analizar y cargar dictamen"
      },
      {
        id: "con_dictamen",
        label: "Con dictamen",
        tone: "primary",
        plazoDias: 7,
        area: "Secretaría",
        accion: "Resolver equivalencias"
      },
      {
        id: "resuelta",
        label: "Resuelta",
        tone: "success",
        final: true,
        outcome: "approved",
        area: "Archivo"
      },
      {
        id: "desistida",
        label: "Desistida",
        tone: "danger",
        final: true,
        outcome: "rejected",
        area: "Archivo"
      }
    ],
    transiciones: {
      presentada: [
        { to: "en_analisis", label: "Iniciar análisis", variant: "primary" },
        { to: "desistida", label: "Marcar desistida", variant: "danger", motivo: true }
      ],
      en_analisis: [
        { to: "con_dictamen", label: "Cargar dictamen", variant: "primary" },
        { to: "desistida", label: "Marcar desistida", variant: "danger", motivo: true }
      ],
      con_dictamen: [{ to: "resuelta", label: "Resolver", variant: "success" }]
    }
  },
  LIC: {
    id: "LIC",
    nombre: "Licencia de Responsable",
    descripcion: "Pedido de licencia (enfermedad, estudio, evaluación, duelo…) con o sin goce de haberes.",
    categoria: "Administrativo",
    camino: ["solicitada", "autorizada", "en_curso", "finalizada"],
    estados: [
      {
        id: "solicitada",
        label: "Solicitada",
        tone: "warning",
        plazoDias: 5,
        area: "Secretaría",
        accion: "Autorizar o denegar"
      },
      {
        id: "autorizada",
        label: "Autorizada",
        tone: "primary",
        area: "Decanato",
        accion: "Registrar inicio"
      },
      { id: "en_curso", label: "En curso", tone: "info", area: "Decanato", accion: "Registrar finalización" },
      {
        id: "finalizada",
        label: "Finalizada",
        tone: "success",
        final: true,
        outcome: "approved",
        area: "Archivo"
      },
      { id: "denegada", label: "Denegada", tone: "danger", final: true, outcome: "rejected", area: "Archivo" }
    ],
    transiciones: {
      solicitada: [
        { to: "autorizada", label: "Autorizar", variant: "success" },
        { to: "denegada", label: "Denegar", variant: "danger", motivo: true }
      ],
      autorizada: [{ to: "en_curso", label: "Registrar inicio", variant: "primary" }],
      en_curso: [{ to: "finalizada", label: "Finalizar", variant: "success" }]
    }
  },
  PLANILLA: {
    id: "PLANILLA",
    nombre: "Planilla de Evaluación",
    descripcion: "Planilla de una evaluación: carga de notas, cierre, control y validación.",
    categoria: "Académico",
    camino: ["abierto", "cerrado", "controlado", "validado"],
    estados: [
      {
        id: "abierto",
        label: "Abierto",
        tone: "info",
        plazoDias: 10,
        area: "Administración",
        accion: "Cargar notas y cerrar"
      },
      {
        id: "cerrado",
        label: "Cerrado",
        tone: "neutral",
        plazoDias: 3,
        area: "Administración Central",
        accion: "Controlar planilla"
      },
      {
        id: "controlado",
        label: "Controlado",
        tone: "primary",
        area: "Control Académico",
        accion: "Validar planilla"
      },
      {
        id: "validado",
        label: "Validado",
        tone: "success",
        final: true,
        outcome: "approved",
        area: "Archivo"
      },
      {
        id: "devuelto",
        label: "Devuelto para corregir",
        tone: "warning",
        plazoDias: 2,
        area: "Administración",
        accion: "Corregir y volver a cerrar"
      }
    ],
    transiciones: {
      abierto: [{ to: "cerrado", label: "Cerrar planilla", variant: "primary" }],
      cerrado: [
        { to: "controlado", label: "Marcar controlada", variant: "primary" },
        { to: "devuelto", label: "Devolver para corregir", variant: "warning", motivo: true }
      ],
      controlado: [{ to: "validado", label: "Validar", variant: "success" }],
      devuelto: [{ to: "cerrado", label: "Volver a cerrar", variant: "primary" }]
    }
  }
};

export const TIPO_IDS: TipoId[] = ["CERT", "EQUIV", "LIC", "PLANILLA"];

/* Personas */

export type Participante = {
  numero: string;
  dni: string;
  apellido: string;
  nombre: string;
  especialidad: string;
};

const APELLIDOS = [
  "Acosta",
  "Benítez",
  "Cabrera",
  "Domínguez",
  "Escobar",
  "Fernández",
  "Giménez",
  "Herrera",
  "Ibarra",
  "Juárez",
  "Ledesma",
  "Molina",
  "Navarro",
  "Ojeda",
  "Paz",
  "Quiroga",
  "Ríos",
  "Sosa",
  "Toledo",
  "Vera"
];
const NOMBRES = [
  "Lucía",
  "Mateo",
  "Valentina",
  "Santiago",
  "Camila",
  "Joaquín",
  "Martina",
  "Tomás",
  "Florencia",
  "Agustín",
  "Sofía",
  "Facundo",
  "Julieta",
  "Ignacio",
  "Micaela",
  "Franco",
  "Abril",
  "Bautista",
  "Delfina",
  "Lautaro"
];

export const PARTICIPANTES: Participante[] = APELLIDOS.map((apellido, i) => ({
  numero: String(30_120 + i * 37),
  dni: String(40_118_250 + i * 104_731),
  apellido,
  nombre: NOMBRES[i] ?? "",
  especialidad: ESPECIALIDADES[i % ESPECIALIDADES.length] ?? "Cumplimiento"
}));

export const participanteLabel = (a: Participante) => `${a.apellido}, ${a.nombre}`;

const RESPONSABLES = [
  "Prof. Laura Martínez",
  "Dr. Ricardo Peralta",
  "Lic. Gabriela Sánchez",
  "Ing. Pablo Correa",
  "Mg. Silvia Romero",
  "Dr. Esteban Villalba",
  "Lic. Natalia Ferreyra"
];

export const MATERIAS = [
  "Legales Civil I",
  "Contabilidad Básica",
  "Fundamentos I",
  "Atención General",
  "Gestión de Procesos y Datos",
  "Anatomía y Fisiología",
  "Introducción a la Economía",
  "Legales Constitucional"
];

export const MOTIVOS_CERT = ["Presentación laboral", "Obra social", "Beca", "ANSES", "Otro"] as const;
export const TIPOS_LICENCIA = [
  "Enfermedad",
  "Estudio",
  "Maternidad/Paternidad",
  "Razones particulares",
  "Duelo",
  "Evaluación"
] as const;
export const TIPOS_DOCUMENTO = [
  "DNI",
  "Certificado analítico",
  "Programa de materia",
  "Certificado médico",
  "Nota",
  "Planilla firmada",
  "Otro"
] as const;

/* Datos propios de cada tipo */

export type MateriaEquiv = { nombre: string; nota: number; anio: number; cargaHoraria: number };

export type DatosTramite =
  | {
      kind: "CERT";
      participante: Participante;
      motivo: string;
      destinatario: string;
      copias: number;
      observaciones: string;
    }
  | {
      kind: "EQUIV";
      participante: Participante;
      institucionOrigen: string;
      especialidadOrigen: string;
      materias: MateriaEquiv[];
    }
  | {
      kind: "LIC";
      responsable: string;
      expediente: string;
      tipoLicencia: string;
      desde: Date;
      hasta: Date;
      conGoce: boolean;
      motivo: string;
    }
  | {
      kind: "PLANILLA";
      materia: string;
      especialidad: string;
      llamado: string;
      fechaMesa: Date;
      inscriptos: number;
      responsable: string;
    };

export type Antivirus = "limpio" | "pendiente" | "infectado";

export type Adjunto = {
  id: string;
  nombre: string;
  tipoDoc: string;
  mime: string;
  size: number;
  antivirus: Antivirus;
  subidoPor: string;
  fecha: Date;
  /** Archivo real (subido en el demo); sin él, el contenido se genera en `adjuntoBlob`. */
  file?: Blob;
};

export type EventoKind = "creado" | "estado" | "pase" | "documento" | "firma" | "comentario";
export type Evento = {
  id: string;
  fecha: Date;
  kind: EventoKind;
  texto: string;
  autor: string;
  detalle?: string;
};
export type Comentario = { id: string; fecha: Date; autor: string; texto: string };
export type Firma = { id: string; firmante: string; rol: string; firmada: boolean; fecha?: Date };

export type Tramite = {
  id: string;
  numero: string;
  asunto: string;
  tipo: TipoId;
  estado: string;
  solicitante: string;
  area: Area;
  creado: Date;
  actualizado: Date;
  /** Desde cuándo está en el estado actual (para calcular la demora). */
  estadoDesde: Date;
  misRoles: Rol[];
  adjuntos: Adjunto[];
  eventos: Evento[];
  comentarios: Comentario[];
  firmas: Firma[];
  datos: DatosTramite;
};

/* Helpers de dominio */

export const tipoDe = (t: Pick<Tramite, "tipo">): TipoDef => TIPOS[t.tipo];

export const estadoDef = (tipo: TipoId, estado: string): EstadoDef =>
  TIPOS[tipo].estados.find((e) => e.id === estado) ?? {
    id: estado,
    label: estado,
    tone: "neutral",
    area: "Evaluación de Entradas"
  };

export const transicionesDe = (t: Pick<Tramite, "tipo" | "estado">): Transicion[] =>
  TIPOS[t.tipo].transiciones[t.estado] ?? [];

export const diasEnEstado = (t: Pick<Tramite, "estadoDesde">, now = TRAMITES_NOW): number =>
  Math.floor((now.getTime() - t.estadoDesde.getTime()) / DAY);

export const isDemorado = (
  t: Pick<Tramite, "tipo" | "estado" | "estadoDesde">,
  now = TRAMITES_NOW
): boolean => {
  const def = estadoDef(t.tipo, t.estado);
  return !def.final && def.plazoDias !== undefined && diasEnEstado(t, now) > def.plazoDias;
};

export const isFinal = (t: Pick<Tramite, "tipo" | "estado">): boolean => !!estadoDef(t.tipo, t.estado).final;

/** Estado final que aprueba el trámite: al llegar, las firmas pendientes quedan firmadas. */
export const isAprobacion = (def: EstadoDef): boolean => def.final === true && def.outcome === "approved";

/** "Te toca a vos": tienes un rol y el trámite sigue abierto. */
export const meToca = (t: Tramite): boolean => t.misRoles.length > 0 && !isFinal(t);

const pad = (n: number) => String(n).padStart(2, "0");
// Formatear una fecha no es un dato de ejemplo: vive en `../isoDate` junto al resto del formato visible.
export const fmtDate = formatDayNumeric;
export const fmtDateTime = (d: Date) => `${fmtDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const fmtIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const ME = "Nicolás A.";

/* Contenido de los adjuntos (generado en código: sin archivos binarios en el repo) */

const MINI_PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 160]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 58>>stream
BT /F1 16 Tf 24 90 Td (Certificado de ejemplo) Tj ET
endstream
endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`;

const svgDoc = (title: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">` +
  `<rect width="480" height="300" rx="18" fill="#f3f0ff"/>` +
  `<rect x="28" y="28" width="120" height="150" rx="10" fill="#d9d0ff"/>` +
  `<rect x="172" y="44" width="250" height="18" rx="9" fill="#b9a8ff"/>` +
  `<rect x="172" y="80" width="200" height="14" rx="7" fill="#d9d0ff"/>` +
  `<rect x="172" y="108" width="220" height="14" rx="7" fill="#d9d0ff"/>` +
  `<text x="28" y="240" font-family="sans-serif" font-size="22" fill="#4b3a99">${title}</text></svg>`;

/** Blob del adjunto: el archivo subido, o un contenido de ejemplo según el tipo MIME. */
export const adjuntoBlob = (a: Adjunto): Blob => {
  if (a.file) return a.file;
  if (a.mime === "application/pdf") return new Blob([MINI_PDF], { type: "application/pdf" });
  if (a.mime.startsWith("image/")) return new Blob([svgDoc(a.tipoDoc)], { type: "image/svg+xml" });
  return new Blob([`${a.tipoDoc}\n\nArchivo de ejemplo: ${a.nombre}\n`], { type: "text/plain" });
};

/* Generación determinista */

const pick = <T>(list: readonly T[], i: number): T => list[((i % list.length) + list.length) % list.length]!;

const ROLES_POR_INDICE: Rol[][] = [
  ["revisor"],
  ["firmante"],
  ["administracion"],
  [],
  ["revisor", "firmante"]
];

const PLAN: { tipo: TipoId; n: number; base: number }[] = [
  { tipo: "CERT", n: 12, base: 123 },
  { tipo: "EQUIV", n: 9, base: 45 },
  { tipo: "LIC", n: 7, base: 12 },
  { tipo: "PLANILLA", n: 4, base: 5 }
];

const buildDatos = (tipo: TipoId, i: number, participante: Participante): DatosTramite => {
  switch (tipo) {
    case "CERT":
      return {
        kind: "CERT",
        participante,
        motivo: pick(MOTIVOS_CERT, i),
        destinatario: pick(["A quien corresponda", "OSDE", "ANSES", "Banco Nación", "Empresa Arcor"], i),
        copias: 1 + (i % 3),
        observaciones: i % 3 === 0 ? "Necesito la constancia con firma digital." : ""
      };
    case "EQUIV":
      return {
        kind: "EQUIV",
        participante,
        institucionOrigen: pick(["UNER", "UADER", "UNL", "UTN Paraná"], i),
        especialidadOrigen: pick(
          ["Cumplimiento", "Lic. en Economía", "Tecnología Industrial", "Enfermería"],
          i
        ),
        materias: Array.from({ length: 2 + (i % 3) }, (_, k) => ({
          nombre: pick(MATERIAS, i + k * 3),
          nota: 4 + ((i + k * 2) % 7),
          anio: 2021 + ((i + k) % 5),
          cargaHoraria: 64 + ((i + k) % 3) * 32
        }))
      };
    case "LIC": {
      const desde = new Date(2026, 9, 10 + (i % 15));
      return {
        kind: "LIC",
        responsable: pick(RESPONSABLES, i),
        expediente: String(5_100 + i * 13),
        tipoLicencia: pick(TIPOS_LICENCIA, i),
        desde,
        hasta: new Date(desde.getTime() + (3 + (i % 10)) * DAY),
        conGoce: i % 3 !== 2,
        motivo: "Según la documentación adjunta."
      };
    }
    case "PLANILLA":
      return {
        kind: "PLANILLA",
        materia: pick(MATERIAS, i),
        especialidad: pick(ESPECIALIDADES, i),
        llamado: `${1 + (i % 2)}º llamado · Turno octubre`,
        fechaMesa: new Date(2026, 9, 5 + i),
        inscriptos: 18 + ((i * 7) % 25),
        responsable: pick(RESPONSABLES, i + 2)
      };
  }
};

const asuntoDe = (datos: DatosTramite): string => {
  switch (datos.kind) {
    case "CERT":
      return `Certificado de participante regular · ${datos.participante.apellido}, ${datos.participante.nombre}`;
    case "EQUIV":
      return `Equivalencias desde ${datos.institucionOrigen} · ${datos.participante.apellido}`;
    case "LIC":
      return `Licencia por ${datos.tipoLicencia.toLowerCase()} · ${datos.responsable}`;
    case "PLANILLA":
      return `Planilla ${datos.materia} · ${datos.llamado.split(" · ")[0]}`;
  }
};

export const solicitanteDe = (datos: DatosTramite): string =>
  datos.kind === "CERT" || datos.kind === "EQUIV"
    ? participanteLabel(datos.participante)
    : datos.kind === "LIC"
      ? datos.responsable
      : "Administración";

/** Camino recorrido hasta `estado` (para eventos y pasos): el camino feliz o la rama de salida. */
export const recorridoHasta = (tipo: TipoId, estado: string): string[] => {
  const def = TIPOS[tipo];
  const idx = def.camino.indexOf(estado);
  if (idx >= 0) return def.camino.slice(0, idx + 1);
  // Rama (rechazado, desistida, devuelto…): el último estado del camino que tiene esa transición.
  const from = [...def.camino]
    .reverse()
    .find((s) => (def.transiciones[s] ?? []).some((t) => t.to === estado));
  const fromIdx = from ? def.camino.indexOf(from) : 0;
  return [...def.camino.slice(0, fromIdx + 1), estado];
};

const adjuntosIniciales = (tipo: TipoId, i: number, autor: string, fecha: Date, id: string): Adjunto[] => {
  const base: Adjunto[] = [
    {
      id: `${id}-a1`,
      nombre: "dni-frente.png",
      tipoDoc: "DNI",
      mime: "image/png",
      size: 182_400 + i * 311,
      antivirus: "limpio",
      subidoPor: autor,
      fecha
    }
  ];
  if (tipo === "EQUIV")
    base.push(
      {
        id: `${id}-a2`,
        nombre: "certificado-analitico.pdf",
        tipoDoc: "Certificado analítico",
        mime: "application/pdf",
        size: 412_118 + i * 97,
        antivirus: i % 4 === 1 ? "pendiente" : "limpio",
        subidoPor: autor,
        fecha
      },
      {
        id: `${id}-a3`,
        nombre: "programas.txt",
        tipoDoc: "Programa de materia",
        mime: "text/plain",
        size: 8_240,
        antivirus: "limpio",
        subidoPor: autor,
        fecha
      }
    );
  if (tipo === "LIC")
    base.push({
      id: `${id}-a2`,
      nombre: "certificado-medico.pdf",
      tipoDoc: "Certificado médico",
      mime: "application/pdf",
      size: 96_512,
      antivirus: i % 5 === 3 ? "infectado" : "limpio",
      subidoPor: autor,
      fecha
    });
  if (tipo === "PLANILLA")
    base[0] = {
      ...base[0]!,
      nombre: "planilla-borrador.pdf",
      tipoDoc: "Planilla firmada",
      mime: "application/pdf"
    };
  return base;
};

const build = (): Tramite[] => {
  const out: Tramite[] = [];
  let i = 0;
  for (const { tipo, n, base } of PLAN) {
    const def = TIPOS[tipo];
    for (let k = 0; k < n; k++, i++) {
      const estados = def.estados;
      const estado = pick(estados, k * 3 + i).id;
      const participante = pick(PARTICIPANTES, i * 7);
      const datos = buildDatos(tipo, i, participante);
      const solicitante = solicitanteDe(datos);
      const numero = `${tipo}-2026-${String(base + k).padStart(6, "0")}`;
      const id = numero.toLowerCase();
      const estadoDesde = daysAgo((i * 5) % 19, (i * 3) % 9);
      const pasos = recorridoHasta(tipo, estado);
      const creado = new Date(estadoDesde.getTime() - (pasos.length - 1) * (2 + (i % 4)) * DAY - 3_600_000);
      const estDef = estadoDef(tipo, estado);
      const area: Area = i % 9 === 4 && !estDef.final ? "Educación a Distancia" : estDef.area;

      const eventos: Evento[] = [
        { id: `${id}-e0`, fecha: creado, kind: "creado", texto: "Trámite creado", autor: solicitante },
        {
          id: `${id}-e1`,
          fecha: new Date(creado.getTime() + 600_000),
          kind: "documento",
          texto: "Documento adjuntado",
          autor: solicitante,
          detalle: "DNI"
        }
      ];
      pasos.slice(1).forEach((s, j) => {
        const fecha =
          j === pasos.length - 2 ? estadoDesde : new Date(creado.getTime() + (j + 1) * (2 + (i % 4)) * DAY);
        const prev = estadoDef(tipo, pasos[j]!);
        const next = estadoDef(tipo, s);
        if (prev.area !== next.area)
          eventos.push({
            id: `${id}-p${j}`,
            fecha: new Date(fecha.getTime() - 60_000),
            kind: "pase",
            texto: "Pase de área",
            autor: pick(RESPONSABLES, i + j),
            detalle: `${prev.area} → ${next.area}`
          });
        eventos.push({
          id: `${id}-s${j}`,
          fecha,
          kind: "estado",
          texto: "Cambio de estado",
          autor: pick(RESPONSABLES, i + j),
          detalle: `${prev.label} → ${next.label}`
        });
      });

      const comentarios: Comentario[] =
        i % 3 === 0
          ? [
              {
                id: `${id}-c1`,
                fecha: new Date(creado.getTime() + DAY),
                autor: pick(RESPONSABLES, i + 1),
                texto: "Revisa que el DNI esté vigente antes de avanzar."
              },
              {
                id: `${id}-c2`,
                fecha: new Date(creado.getTime() + DAY + 7_200_000),
                autor: solicitante,
                texto: "Ya subí la copia actualizada, gracias."
              }
            ]
          : [];

      const firmas: Firma[] =
        tipo === "CERT" || tipo === "PLANILLA"
          ? [
              {
                id: `${id}-f1`,
                firmante: pick(RESPONSABLES, i + 3),
                rol: tipo === "PLANILLA" ? "Responsable a cargo" : "Administración",
                firmada: isAprobacion(estDef) || estado === "cerrado" || estado === "controlado",
                ...(isAprobacion(estDef) ? { fecha: estadoDesde } : {})
              },
              {
                id: `${id}-f2`,
                firmante: "Secretaría General",
                rol: "Secretario/a",
                firmada: estado === "emitido" || estado === "validado",
                ...(estado === "emitido" || estado === "validado" ? { fecha: estadoDesde } : {})
              }
            ]
          : tipo === "LIC"
            ? [
                {
                  id: `${id}-f1`,
                  firmante: "Decanato",
                  rol: "Decano/a",
                  firmada: estado !== "solicitada" && estado !== "denegada",
                  ...(estado !== "solicitada" && estado !== "denegada" ? { fecha: estadoDesde } : {})
                }
              ]
            : [];

      out.push({
        id,
        numero,
        asunto: asuntoDe(datos),
        tipo,
        estado,
        solicitante,
        area,
        creado,
        actualizado: estadoDesde,
        estadoDesde,
        misRoles: pick(ROLES_POR_INDICE, i),
        adjuntos: adjuntosIniciales(tipo, i, solicitante, new Date(creado.getTime() + 600_000), id),
        eventos,
        comentarios,
        firmas,
        datos
      });
    }
  }
  return out.sort((a, b) => b.actualizado.getTime() - a.actualizado.getTime());
};

/** Trámites iniciales (orden: actualizados más recientes primero). */
export const TRAMITES_SEED: Tramite[] = build();

export type TramiteNotification = {
  id: string;
  title: string;
  description: string;
  date: Date;
  read?: boolean;
  tramiteId: string;
};

export const NOTIFICACIONES_SEED: TramiteNotification[] = TRAMITES_SEED.slice(0, 5).map((t, i) => ({
  id: `n${i + 1}`,
  title: pick(
    [
      "Te asignaron un trámite",
      "Nuevo comentario",
      "Pase de área recibido",
      "Documento adjuntado",
      "Trámite demorado"
    ],
    i
  ),
  description: `${t.numero} · ${t.asunto}`,
  date: daysAgo(i === 0 ? 0 : i - 1, i === 0 ? 1 : 3),
  ...(i >= 3 ? { read: true } : {}),
  tramiteId: t.id
}));

/** Búsqueda remota simulada de participantes (para el select async). */
export const buscarParticipantes = (query: string, signal: AbortSignal): Promise<Participante[]> =>
  new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      const q = query.trim().toLowerCase();
      resolve(
        PARTICIPANTES.filter(
          (a) => !q || `${a.apellido} ${a.nombre} ${a.dni} ${a.numero}`.toLowerCase().includes(q)
        )
      );
    }, 600);
    signal.addEventListener("abort", () => {
      window.clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
