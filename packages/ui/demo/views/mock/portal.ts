import type { Tone } from "./types";

export type PortalBucket = "toca" | "curso" | "demorados";

export type PortalTramite = {
  id: string;
  numero: string;
  tramite: string;
  queHacer: string;
  estado: string;
  estadoTone: Tone;
  bucket: PortalBucket;
  modulo: "Académico" | "Administrativo";
  /** Plazo como desplazamiento en horas desde "ahora" (negativo = vencido). */
  plazoHoras?: number;
};

export const PORTAL_USUARIO = { nombre: "Lucía" };

export const PORTAL_TRAMITES: ReadonlyArray<PortalTramite> = [
  {
    id: "t1",
    numero: "EQUIV-2026-000007",
    tramite: "Equivalencias",
    queHacer: "Subir certificado analítico",
    estado: "Esperando documentación",
    estadoTone: "warning",
    bucket: "toca",
    modulo: "Académico",
    plazoHoras: 20
  },
  {
    id: "t2",
    numero: "EQUIV-2026-000011",
    tramite: "Equivalencias",
    queHacer: "Confirmar materias a reconocer",
    estado: "Esperando tu respuesta",
    estadoTone: "warning",
    bucket: "toca",
    modulo: "Académico",
    plazoHoras: 72
  },
  {
    id: "t3",
    numero: "BECA-2026-000032",
    tramite: "Solicitud de beca",
    queHacer: "Completar declaración jurada",
    estado: "Pendiente de firma",
    estadoTone: "primary",
    bucket: "toca",
    modulo: "Administrativo",
    plazoHoras: 120
  },
  {
    id: "t4",
    numero: "CERT-2026-000140",
    tramite: "Certificado de participante regular",
    queHacer: "Elegir el destino del certificado",
    estado: "Borrador",
    estadoTone: "muted",
    bucket: "toca",
    modulo: "Académico"
  },
  {
    id: "t5",
    numero: "EVALUACION-2026-000221",
    tramite: "Inscripción a evaluación especial",
    queHacer: "Adjuntar comprobante de pago",
    estado: "Esperando documentación",
    estadoTone: "warning",
    bucket: "toca",
    modulo: "Académico",
    plazoHoras: 6
  },
  {
    id: "t6",
    numero: "REINC-2026-000004",
    tramite: "Reincorporación",
    queHacer: "Aceptar condiciones de reingreso",
    estado: "Esperando tu respuesta",
    estadoTone: "warning",
    bucket: "toca",
    modulo: "Académico",
    plazoHoras: 200
  },
  {
    id: "t7",
    numero: "PLAN-2026-000019",
    tramite: "Cambio de plan de estudios",
    queHacer: "Revisar la propuesta de plan",
    estado: "En revisión del participante",
    estadoTone: "info",
    bucket: "toca",
    modulo: "Académico",
    plazoHoras: 96
  },
  {
    id: "t8",
    numero: "ADM-2026-000088",
    tramite: "Actualización de datos personales",
    queHacer: "Corregir el domicilio informado",
    estado: "Observado",
    estadoTone: "danger",
    bucket: "toca",
    modulo: "Administrativo",
    plazoHoras: 48
  },
  {
    id: "t9",
    numero: "EQUIV-2026-000003",
    tramite: "Equivalencias",
    queHacer: "Esperá la evaluación de la sección",
    estado: "En evaluación",
    estadoTone: "info",
    bucket: "curso",
    modulo: "Académico"
  },
  {
    id: "t10",
    numero: "TIT-2026-000012",
    tramite: "Solicitud de título",
    queHacer: "Esperá la verificación de expediente",
    estado: "En verificación",
    estadoTone: "info",
    bucket: "curso",
    modulo: "Académico"
  },
  {
    id: "t11",
    numero: "BECA-2026-000014",
    tramite: "Solicitud de beca",
    queHacer: "Esperá el dictamen de Bienestar",
    estado: "En análisis",
    estadoTone: "info",
    bucket: "curso",
    modulo: "Administrativo"
  },
  {
    id: "t12",
    numero: "CERT-2026-000098",
    tramite: "Certificado de materias aprobadas",
    queHacer: "Esperá la emisión del certificado",
    estado: "En emisión",
    estadoTone: "success",
    bucket: "curso",
    modulo: "Académico"
  },
  {
    id: "t13",
    numero: "EQUIV-2025-000412",
    tramite: "Equivalencias",
    queHacer: "Subir programas de las materias",
    estado: "Vencido",
    estadoTone: "danger",
    bucket: "demorados",
    modulo: "Académico",
    plazoHoras: -96
  },
  {
    id: "t14",
    numero: "EVALUACION-2026-000190",
    tramite: "Inscripción a evaluación especial",
    queHacer: "Regularizar el pago pendiente",
    estado: "Vencido",
    estadoTone: "danger",
    bucket: "demorados",
    modulo: "Académico",
    plazoHoras: -30
  },
  {
    id: "t15",
    numero: "ADM-2026-000051",
    tramite: "Constancia de domicilio",
    queHacer: "Presentar comprobante de domicilio",
    estado: "Demorado",
    estadoTone: "danger",
    bucket: "demorados",
    modulo: "Administrativo",
    plazoHoras: -240
  }
];

export const bucketCount = (b: PortalBucket): number => PORTAL_TRAMITES.filter((t) => t.bucket === b).length;

/** Fecha absoluta del plazo (se calcula al render para que el demo nunca quede "viejo"). */
export const plazoDate = (t: PortalTramite): Date | null =>
  t.plazoHoras === undefined ? null : new Date(Date.now() + t.plazoHoras * 3_600_000);
