/**
 * Normas de ejemplo del Digesto. Todo es ficticio y determinista: fechas fijas, sin `Date.now()` ni azar,
 * porque las pantallas se fotografían en la regresión visual. Los contadores de las facetas NO se escriben
 * acá: se derivan de estos datos (`digestoLogic.ts`).
 */

export type TipoNorma = "Ordenanza" | "Resolución" | "Disposición";

export type Organo = "Consejo Superior" | "Rectorado" | "Secretaría Académica";

export type Vigencia = "vigente" | "modificada" | "derogada" | "suspendida" | "vencida" | "sin-verificar";

/** Cómo una norma se relaciona con otra. Se guarda sólo en la norma de origen (saliente); la entrante se deriva. */
export type RelacionTipo = "deroga" | "modifica" | "reglamenta" | "cita";

export type Relacion = { tipo: RelacionTipo; destino: string };

/**
 * Un bloque de la hoja simulada. `titulo` y `encabezado` van centrados; `articulo` y `parrafo` justificados;
 * `cita` es la transcripción de un texto (sangrada); `cierre` es la línea final.
 */
export type DocBloque = {
  clase: "titulo" | "encabezado" | "parrafo" | "articulo" | "cita" | "cierre";
  texto: string;
};

export type Norma = {
  id: string;
  tipo: TipoNorma;
  numero: number;
  anio: number;
  titulo: string;
  organo: Organo;
  unidad: string;
  /** Fecha de suscripción (`yyyy-mm-dd`). */
  suscripta: string;
  /** Fecha de publicación (`yyyy-mm-dd`): es la que se muestra en listas y la que firma la cita completa. */
  publicada: string;
  resumen: string;
  /** Fragmento del texto, de donde sale el extracto con las coincidencias resaltadas. */
  texto: string;
  temas: string[];
  vigencia: Vigencia;
  firmaValida: boolean;
  firmante?: string;
  relaciones: Relacion[];
  /** Hoja simulada, página por página. Sin ella, `paginasDeNorma` arma una genérica. */
  documento?: DocBloque[][];
};

/** La norma que abre el visor cuando la ruta no trae id. */
export const NORMA_VISOR_ID = "res-285-2026";

const DOC_RES_285_2026: DocBloque[][] = [
  [
    { clase: "titulo", texto: "RESOLUCIÓN CS N° 285/26" },
    { clase: "encabezado", texto: "Consejo Superior · Montevideo, 15 de marzo de 2026" },
    {
      clase: "parrafo",
      texto:
        "VISTO el régimen de contrataciones aprobado por la Ordenanza Nº 212/2022 y las observaciones formuladas por la Auditoría Interna,"
    },
    {
      clase: "parrafo",
      texto: "CONSIDERANDO que es necesario unificar los criterios de compra de bienes y servicios,"
    },
    {
      clase: "parrafo",
      texto:
        "Que los procedimientos vigentes no distinguen los montos menores de los que requieren llamado abierto,"
    }
  ],
  [
    { clase: "encabezado", texto: "El Consejo Superior RESUELVE:" },
    {
      clase: "articulo",
      texto: "ARTÍCULO 1°.- Apruébase el Reglamento de Contrataciones que se agrega como Anexo I."
    },
    {
      clase: "articulo",
      texto:
        "ARTÍCULO 2°.- Las compras menores a la suma fijada por el Anexo I se resuelven por comparación de, al menos, tres precios."
    },
    {
      clase: "articulo",
      texto:
        "ARTÍCULO 3°.- Los llamados abiertos se publican en el sitio institucional con diez días de anticipación."
    },
    {
      clase: "articulo",
      texto: "ARTÍCULO 4°.- La Dirección de Compras lleva el registro de proveedores y lo actualiza cada año."
    }
  ],
  [
    {
      clase: "articulo",
      texto: "ARTÍCULO 5°.- Deróganse las disposiciones internas que se opongan a lo aquí establecido."
    },
    {
      clase: "articulo",
      texto: "ARTÍCULO 6°.- La presente resolución rige a partir de su publicación."
    },
    { clase: "articulo", texto: "ARTÍCULO 7°.- Comuníquese y archívese." },
    { clase: "cierre", texto: "Firmado digitalmente por la Secretaría General del Consejo Superior." }
  ]
];

const DOC_RES_10_2025: DocBloque[][] = [
  [
    { clase: "titulo", texto: "RESOLUCIÓN 10/2025" },
    { clase: "encabezado", texto: "Consejo Superior · Montevideo, 2 de mayo de 2025" },
    {
      clase: "parrafo",
      texto: "VISTO la Ordenanza Nº 1/2024, y CONSIDERANDO que es necesario actualizar los montos,"
    },
    {
      clase: "parrafo",
      texto: "Que el reglamento prevé la revisión periódica de los valores de cada beca,"
    }
  ],
  [
    { clase: "encabezado", texto: "RESUELVE:" },
    {
      clase: "articulo",
      texto: "ARTÍCULO 1°.- Modifícase el artículo 3 de la Ordenanza Nº 1/2024, que queda redactado así:"
    },
    { clase: "cita", texto: "“El monto de cada beca lo fija semestralmente el Consejo Superior.”" },
    {
      clase: "articulo",
      texto: "ARTÍCULO 2°.- La presente resolución rige desde el semestre siguiente a su publicación."
    }
  ],
  [
    { clase: "articulo", texto: "ARTÍCULO 3°.- Comuníquese y archívese." },
    { clase: "cierre", texto: "Firmado digitalmente por la Secretaría General del Consejo Superior." }
  ]
];

export const NORMAS: Norma[] = [
  {
    id: "ord-1-2024",
    tipo: "Ordenanza",
    numero: 1,
    anio: 2024,
    titulo: "Reglamento de becas",
    organo: "Consejo Superior",
    unidad: "Institución",
    suscripta: "2024-03-12",
    publicada: "2024-03-15",
    resumen: "Aprueba el reglamento general de becas.",
    texto:
      "Apruébase el reglamento general de becas de la Universidad. Las becas se otorgan por semestre, según el mérito académico y la situación socioeconómica de cada solicitante.",
    temas: ["Becas"],
    vigencia: "modificada",
    firmaValida: true,
    firmante: "Secretaría General del Consejo Superior",
    relaciones: []
  },
  {
    id: "res-10-2025",
    tipo: "Resolución",
    numero: 10,
    anio: 2025,
    titulo: "Modificación del reglamento de becas",
    organo: "Consejo Superior",
    unidad: "Institución",
    suscripta: "2025-04-29",
    publicada: "2025-05-02",
    resumen: "Modifica el artículo 3 de la Ordenanza Nº 1/2024.",
    texto:
      "Modifícase el artículo 3 de la Ordenanza Nº 1/2024, que queda redactado así: el monto de cada beca lo fija semestralmente el Consejo Superior. Comuníquese y archívese.",
    temas: ["Becas", "Reglamentos"],
    vigencia: "vigente",
    firmaValida: true,
    firmante: "Secretaría General del Consejo Superior",
    relaciones: [{ tipo: "modifica", destino: "ord-1-2024" }],
    documento: DOC_RES_10_2025
  },
  {
    id: "res-11-2025",
    tipo: "Resolución",
    numero: 11,
    anio: 2025,
    titulo: "Calendario académico",
    organo: "Rectorado",
    unidad: "Institución",
    suscripta: "2025-06-18",
    publicada: "2025-06-20",
    resumen: "Deroga la Resolución Nº 99/2019 y aprueba el calendario académico.",
    texto:
      "Deróganse la Resolución Nº 99/2019 y sus modificativas. Apruébase el calendario académico del año, con las fechas de inicio de cursos, de exámenes y de receso.",
    temas: ["Calendario académico"],
    vigencia: "vigente",
    firmaValida: true,
    firmante: "Rectorado",
    relaciones: [{ tipo: "deroga", destino: "res-99-2019" }]
  },
  {
    id: "disp-5-2025",
    tipo: "Disposición",
    numero: 5,
    anio: 2025,
    titulo: "Horarios",
    organo: "Secretaría Académica",
    unidad: "Secretaría Académica",
    suscripta: "2025-03-10",
    publicada: "2025-03-10",
    resumen: "Fija los horarios de cursado del primer semestre.",
    texto:
      "Fíjanse los horarios de cursado del primer semestre. Las modificaciones de horario se solicitan ante la Secretaría Académica con diez días de anticipación.",
    temas: ["Horarios", "Cursado"],
    vigencia: "vigente",
    firmaValida: false,
    relaciones: []
  },
  {
    id: "res-285-2026",
    tipo: "Resolución",
    numero: 285,
    anio: 2026,
    titulo: "Aprueba el reglamento de contrataciones",
    organo: "Consejo Superior",
    unidad: "Institución",
    suscripta: "2026-03-12",
    publicada: "2026-03-15",
    resumen: "Aprueba el reglamento de contrataciones de bienes y servicios.",
    texto:
      "Apruébase el reglamento de contrataciones que se agrega como Anexo I. Las compras menores se resuelven por comparación de precios y los llamados abiertos se publican con diez días de anticipación.",
    temas: ["Contrataciones", "Reglamentos"],
    vigencia: "modificada",
    firmaValida: true,
    firmante: "Secretaría General del Consejo Superior",
    relaciones: [
      { tipo: "reglamenta", destino: "ord-212-2022" },
      { tipo: "cita", destino: "ord-1-2024" }
    ],
    documento: DOC_RES_285_2026
  },
  {
    id: "res-301-2026",
    tipo: "Resolución",
    numero: 301,
    anio: 2026,
    titulo: "Modificación del reglamento de contrataciones",
    organo: "Consejo Superior",
    unidad: "Institución",
    suscripta: "2026-06-02",
    publicada: "2026-06-05",
    resumen: "Actualiza el monto de las compras menores del reglamento de contrataciones.",
    texto:
      "Modifícase el artículo 2 de la Resolución CS N° 285/26: las compras menores se actualizan según el valor de la unidad indexada. El resto del reglamento se mantiene sin cambios.",
    temas: ["Contrataciones", "Reglamentos"],
    vigencia: "vigente",
    firmaValida: true,
    firmante: "Secretaría General del Consejo Superior",
    relaciones: [{ tipo: "modifica", destino: "res-285-2026" }]
  },
  {
    id: "res-99-2019",
    tipo: "Resolución",
    numero: 99,
    anio: 2019,
    titulo: "Calendario académico 2019",
    organo: "Rectorado",
    unidad: "Institución",
    suscripta: "2019-02-11",
    publicada: "2019-02-14",
    resumen: "Aprueba el calendario académico del año 2019.",
    texto:
      "Apruébase el calendario académico del año 2019, con las fechas de inicio de cursos y de exámenes ordinarios.",
    temas: ["Calendario académico"],
    vigencia: "derogada",
    firmaValida: false,
    relaciones: []
  },
  {
    id: "ord-212-2022",
    tipo: "Ordenanza",
    numero: 212,
    anio: 2022,
    titulo: "Régimen de contrataciones",
    organo: "Consejo Superior",
    unidad: "Institución",
    suscripta: "2022-08-30",
    publicada: "2022-09-02",
    resumen: "Establece los principios generales del régimen de contrataciones.",
    texto:
      "Establécense los principios generales del régimen de contrataciones: publicidad, igualdad de los oferentes y control. El reglamento fija los procedimientos de cada tipo de compra.",
    temas: ["Contrataciones"],
    vigencia: "vigente",
    firmaValida: true,
    firmante: "Secretaría General del Consejo Superior",
    relaciones: []
  },
  {
    id: "ord-504-2023",
    tipo: "Ordenanza",
    numero: 504,
    anio: 2023,
    titulo: "Residencias estudiantiles",
    organo: "Consejo Superior",
    unidad: "Institución",
    suscripta: "2023-10-03",
    publicada: "2023-10-06",
    resumen: "Regula el acceso y la convivencia en las residencias estudiantiles.",
    texto:
      "Regúlase el acceso a las residencias estudiantiles y las normas de convivencia. El reglamento interno de cada residencia debe ajustarse a esta ordenanza.",
    temas: ["Residencias", "Estudiantes"],
    vigencia: "suspendida",
    firmaValida: true,
    firmante: "Secretaría General del Consejo Superior",
    relaciones: []
  },
  {
    id: "disp-12-2024",
    tipo: "Disposición",
    numero: 12,
    anio: 2024,
    titulo: "Reválida de títulos extranjeros",
    organo: "Secretaría Académica",
    unidad: "Secretaría Académica",
    suscripta: "2024-09-16",
    publicada: "2024-09-16",
    resumen: "Establece el trámite de reválida de títulos extranjeros.",
    texto:
      "Establécese el trámite de reválida de títulos extranjeros: la documentación a presentar, los plazos de evaluación y el reglamento de las pruebas complementarias.",
    temas: ["Reválidas", "Títulos"],
    vigencia: "sin-verificar",
    firmaValida: false,
    relaciones: []
  },
  {
    id: "res-40-2024",
    tipo: "Resolución",
    numero: 40,
    anio: 2024,
    titulo: "Aranceles transitorios 2024",
    organo: "Rectorado",
    unidad: "Institución",
    suscripta: "2024-01-22",
    publicada: "2024-01-25",
    resumen: "Fija los aranceles de grado hasta el 31 de diciembre de 2024.",
    texto:
      "Fíjanse los aranceles de grado hasta el 31 de diciembre de 2024. Vencido ese plazo, los valores se actualizan por resolución del Consejo Superior.",
    temas: ["Aranceles"],
    vigencia: "vencida",
    firmaValida: true,
    firmante: "Rectorado",
    relaciones: []
  },
  {
    id: "disp-3-2026",
    tipo: "Disposición",
    numero: 3,
    anio: 2026,
    titulo: "Concursos docentes: bases generales",
    organo: "Secretaría Académica",
    unidad: "Secretaría Académica",
    suscripta: "2026-02-09",
    publicada: "2026-02-10",
    resumen: "Aprueba las bases generales de los concursos docentes.",
    texto:
      "Apruébanse las bases generales de los concursos docentes: requisitos de los postulantes, integración del tribunal y plazos de impugnación.",
    temas: ["Concursos", "Docentes"],
    vigencia: "vigente",
    firmaValida: true,
    firmante: "Secretaría Académica",
    relaciones: []
  }
];

export const getNorma = (id: string): Norma | undefined => NORMAS.find((n) => n.id === id);
