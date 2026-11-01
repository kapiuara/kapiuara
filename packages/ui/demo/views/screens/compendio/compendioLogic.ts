import type { KapiTimelineTone } from "@kapiuara/ui";
import type { DocBloque, Política, Organo, RelacionTipo, TipoPolitica, Vigencia } from "./mock";

/**
 * Lógica pura del Compendio: filtrado, facetas con cantidad, paginación, resaltado, citas, relaciones,
 * historial y zoom. Los `.tsx` sólo dibujan; acá se decide. Nada de DOM ni de `Date`.
 */

/* ------------------------------------------------------------------ Constantes */

export const TIPOS: readonly TipoPolitica[] = ["Ordenanza", "Resolución", "Disposición"];
export const ORGANOS: readonly Organo[] = ["Directorio", "Gerencia", "Secretaría General"];
export const VIGENCIAS: readonly Vigencia[] = [
  "vigente",
  "modificada",
  "derogada",
  "suspendida",
  "vencida",
  "sin-verificar"
];

/** Políticas por página del buscador. */
export const POR_PAGINA = 20;

/** Máximo de relaciones que se listan en el panel del visor. */
export const RELACIONES_MAX = 3;

export type VigenciaTono = "success" | "info" | "warning" | "danger" | "muted";

export type VigenciaDef = { label: string; ayuda: string; tono: VigenciaTono };

/** Etiqueta del estado y el texto del tooltip que lo explica. */
export const VIGENCIA_DEF: Record<Vigencia, VigenciaDef> = {
  vigente: { label: "Vigente", ayuda: "Rige hoy.", tono: "success" },
  modificada: {
    label: "Modificada",
    ayuda: "Rige con los cambios que le introdujo otra política.",
    tono: "info"
  },
  derogada: { label: "Derogada", ayuda: "Ya no rige: otra política la dejó sin efecto.", tono: "danger" },
  suspendida: {
    label: "Suspendida",
    ayuda: "Suspendida temporalmente: no rige mientras dure la suspensión.",
    tono: "warning"
  },
  vencida: {
    label: "Vencida",
    ayuda: "La política caducó: pasó la fecha de vencimiento de su plazo.",
    tono: "muted"
  },
  "sin-verificar": { label: "Sin verificar", ayuda: "Falta confirmar su estado.", tono: "muted" }
};

/** Opciones de «Vigencia» en la columna de filtros (el resto de los estados sólo está en «Más filtros»). */
export const VIGENCIA_LATERAL: ReadonlyArray<{ valor: Vigencia | "todas"; label: string }> = [
  { valor: "todas", label: "Todas" },
  { valor: "vigente", label: "Solo vigentes" },
  { valor: "derogada", label: "Derogadas" },
  { valor: "modificada", label: "Modificadas" },
  { valor: "suspendida", label: "Suspendidas" }
];

/** Opciones de «Fecha» en la columna de filtros: el año desde el que se busca. */
export const DESDE_OPCIONES: ReadonlyArray<{ valor: number | null; label: string }> = [
  { valor: null, label: "Cualquier fecha" },
  { valor: 2026, label: "Desde 2026" },
  { valor: 2025, label: "Desde 2025" },
  { valor: 2024, label: "Desde 2024" }
];

export const SUGERENCIAS_SIN_RESULTADOS: readonly string[] = [
  "Revise la ortografía de las palabras.",
  "Use menos palabras o palabras más generales.",
  "Quite alguno de los filtros aplicados.",
  "Si busca una política por número, pruebe con el tipo y el año: «ord 504/2023»."
];

/* ------------------------------------------------------------------ Texto */

/** Una letra sin tilde y en minúscula, siempre de largo 1: así los índices del plegado valen para el original. */
const plegarLetra = (c: string): string => c.normalize("NFD").toLowerCase().charAt(0);

/** Minúsculas y sin tildes, conservando el largo (a diferencia de `normalize` sobre toda la cadena). */
export const plegar = (texto: string): string => {
  let out = "";
  for (let i = 0; i < texto.length; i += 1) out += plegarLetra(texto.charAt(i));
  return out;
};

/** Palabras de la búsqueda: plegadas, sin repetidas ni vacías. */
export const tokensDe = (q: string): string[] => [
  ...new Set(
    plegar(q)
      .split(/\s+/)
      .filter((t) => t.length > 0)
  )
];

export type Segmento = { texto: string; coincide: boolean };

/** Parte `texto` en segmentos, marcando los que contienen alguna palabra de `q` (sin distinguir tildes ni mayúsculas). */
export const resaltar = (texto: string, q: string): Segmento[] => {
  const tokens = tokensDe(q);
  if (tokens.length === 0 || texto === "") return [{ texto, coincide: false }];
  const plegado = plegar(texto);
  const rangos: Array<[number, number]> = [];
  for (const token of tokens) {
    let desde = plegado.indexOf(token);
    while (desde !== -1) {
      rangos.push([desde, desde + token.length]);
      desde = plegado.indexOf(token, desde + token.length);
    }
  }
  if (rangos.length === 0) return [{ texto, coincide: false }];
  rangos.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  // Une los rangos que se pisan o se tocan: «beca becas» no debe quedar en dos negritas pegadas.
  const unidos: Array<[number, number]> = [];
  for (const [ini, fin] of rangos) {
    const ultimo = unidos[unidos.length - 1];
    if (ultimo && ini <= ultimo[1]) ultimo[1] = Math.max(ultimo[1], fin);
    else unidos.push([ini, fin]);
  }
  const segmentos: Segmento[] = [];
  let cursor = 0;
  for (const [ini, fin] of unidos) {
    if (ini > cursor) segmentos.push({ texto: texto.slice(cursor, ini), coincide: false });
    segmentos.push({ texto: texto.slice(ini, fin), coincide: true });
    cursor = fin;
  }
  if (cursor < texto.length) segmentos.push({ texto: texto.slice(cursor), coincide: false });
  return segmentos;
};

/** Fragmento de `texto` de hasta `max` letras, centrado en la primera coincidencia, con «…» donde se corta. */
export const extracto = (texto: string, q: string, max = 220): string => {
  if (texto.length <= max) return texto;
  const plegado = plegar(texto);
  let primera = -1;
  for (const token of tokensDe(q)) {
    const i = plegado.indexOf(token);
    if (i !== -1 && (primera === -1 || i < primera)) primera = i;
  }
  let inicio = primera === -1 ? 0 : Math.max(0, primera - Math.floor(max / 4));
  // Empieza en una palabra entera: si cortó a la mitad de una, avanza hasta el siguiente espacio.
  if (inicio > 0) {
    const espacio = texto.indexOf(" ", inicio);
    if (espacio !== -1 && espacio - inicio < max / 4) inicio = espacio + 1;
  }
  const fin = Math.min(texto.length, inicio + max);
  const corte =
    fin === texto.length ? fin : texto.lastIndexOf(" ", fin) > inicio ? texto.lastIndexOf(" ", fin) : fin;
  return `${inicio > 0 ? "…" : ""}${texto.slice(inicio, corte).trim()}${corte < texto.length ? "…" : ""}`;
};

export const contadorPoliticas = (n: number): string =>
  n === 1 ? "1 política encontrada" : `${n} políticas encontradas`;

export const verResultados = (n: number): string => (n === 1 ? "Ver 1 resultado" : `Ver ${n} resultados`);

/* ------------------------------------------------------------------ Citas y fechas */

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre"
];

/** `2026-03-15` a `15 de marzo de 2026`. Un texto que no es un día ISO se devuelve tal cual. */
export const fechaLarga = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const mes = m ? MESES[Number(m[2]) - 1] : undefined;
  if (!m || !mes) return iso;
  return `${Number(m[3])} de ${mes} de ${m[1]}`;
};

const SIGLA: Record<Organo, string> = {
  Directorio: "CS",
  Gerencia: "R",
  "Secretaría General": "SA"
};

const anioCorto = (anio: number): string => String(anio).slice(-2);

/** `Resolución CS N° 285/26`: la forma corta que se pega en un texto. */
export const citaCorta = (n: Política): string =>
  `${n.tipo} ${SIGLA[n.organo]} N° ${n.numero}/${anioCorto(n.anio)}`;

/** `Resolución N° 285/26, del Directorio, Universidad Católica del Uruguay, 15 de marzo de 2026`. */
export const citaCompleta = (n: Política): string =>
  `${n.tipo} N° ${n.numero}/${anioCorto(n.anio)}, del ${n.organo}, Universidad Católica del Uruguay, ${fechaLarga(n.publicada)}`;

export const enlacePermanente = (n: Política): string => `https://compendio.example.org/políticas/${n.id}`;

/** `mailto:` para «Compartir por correo». */
export const enlaceCorreo = (n: Política): string =>
  `mailto:?subject=${encodeURIComponent(citaCorta(n))}&body=${encodeURIComponent(`${citaCompleta(n)}\n${enlacePermanente(n)}`)}`;

/* ------------------------------------------------------------------ Filtrado y facetas */

export type FiltroTipo = TipoPolitica | "todo";

export type Filtros = {
  /** Texto buscado: todas sus palabras tienen que aparecer. */
  q: string;
  tipo: FiltroTipo;
  /** Año desde el que se busca (inclusive); `null` es «cualquier fecha». */
  desde: number | null;
  vigencia: Vigencia | "todas";
  organo: Organo | "cualquiera";
  /** Año exacto («Más filtros»); `null` es cualquiera. */
  anio: number | null;
};

export const FILTROS_VACIOS: Filtros = {
  q: "",
  tipo: "todo",
  desde: null,
  vigencia: "todas",
  organo: "cualquiera",
  anio: null
};

export type Faceta = "tipo" | "desde" | "vigencia" | "organo" | "anio";

/** Hay algo filtrado además del texto. */
export const hayFiltrosActivos = (f: Filtros): boolean =>
  f.tipo !== "todo" ||
  f.desde !== null ||
  f.vigencia !== "todas" ||
  f.organo !== "cualquiera" ||
  f.anio !== null;

/** Texto sobre el que se busca: cita, tipo y número («ord 504/2023»), título, resumen, texto y temas. */
const pajar = (n: Política): string =>
  plegar(
    [citaCorta(n), `${n.tipo} ${n.numero}/${n.anio}`, n.titulo, n.resumen, n.texto, ...n.temas].join(" ")
  );

const cumple = (n: Política, f: Filtros, omitir?: Faceta): boolean =>
  (omitir === "tipo" || f.tipo === "todo" || n.tipo === f.tipo) &&
  (omitir === "desde" || f.desde === null || n.anio >= f.desde) &&
  (omitir === "vigencia" || f.vigencia === "todas" || n.vigencia === f.vigencia) &&
  (omitir === "organo" || f.organo === "cualquiera" || n.organo === f.organo) &&
  (omitir === "anio" || f.anio === null || n.anio === f.anio);

/** Políticas que cumplen el texto y los filtros, en el orden de entrada. `omitir` deja una faceta sin aplicar (para contarla). */
export const filtrar = (políticas: readonly Política[], f: Filtros, omitir?: Faceta): Política[] => {
  const tokens = tokensDe(f.q);
  return políticas.filter((n) => {
    if (!cumple(n, f, omitir)) return false;
    if (tokens.length === 0) return true;
    const texto = pajar(n);
    return tokens.every((t) => texto.includes(t));
  });
};

const peso = (n: Política, tokens: readonly string[]): number => {
  const titulo = plegar(`${citaCorta(n)} ${n.titulo}`);
  const resumen = plegar(`${n.resumen} ${n.temas.join(" ")}`);
  const texto = plegar(n.texto);
  return tokens.reduce(
    (acc, t) =>
      acc + (titulo.includes(t) ? 3 : 0) + (resumen.includes(t) ? 2 : 0) + (texto.includes(t) ? 1 : 0),
    0
  );
};

/** Resultados ordenados: primero los de más coincidencias en título y temas; a igualdad, la más reciente. */
export const buscar = (políticas: readonly Política[], f: Filtros): Política[] => {
  const tokens = tokensDe(f.q);
  return filtrar(políticas, f).sort(
    (a, b) =>
      peso(b, tokens) - peso(a, tokens) || b.publicada.localeCompare(a.publicada) || a.id.localeCompare(b.id)
  );
};

export type Facetas = {
  tipo: Record<FiltroTipo, number>;
  vigencia: Record<Vigencia | "todas", number>;
  organo: Record<Organo | "cualquiera", number>;
  /** Clave: el año, o `cualquiera`. */
  desde: Record<string, number>;
  anio: Record<number, number>;
};

/** Años que tienen alguna política, del más nuevo al más viejo. */
export const aniosDisponibles = (políticas: readonly Política[]): number[] =>
  [...new Set(políticas.map((n) => n.anio))].sort((a, b) => b - a);

/**
 * Cantidad por opción de cada faceta. Cada una se cuenta con el texto y las OTRAS facetas aplicadas, sin la
 * suya: así «Derogadas (1)» dice cuántas habría al elegirla, en vez de colapsar a 0 en las demás.
 */
export const contarFacetas = (políticas: readonly Política[], f: Filtros): Facetas => {
  const sin = (faceta: Faceta) => filtrar(políticas, f, faceta);
  const porTipo = sin("tipo");
  const porVigencia = sin("vigencia");
  const porOrgano = sin("organo");
  const porDesde = sin("desde");
  const porAnio = sin("anio");
  return {
    tipo: {
      todo: porTipo.length,
      ...(Object.fromEntries(TIPOS.map((t) => [t, porTipo.filter((n) => n.tipo === t).length])) as Record<
        TipoPolitica,
        number
      >)
    },
    vigencia: {
      todas: porVigencia.length,
      ...(Object.fromEntries(
        VIGENCIAS.map((v) => [v, porVigencia.filter((n) => n.vigencia === v).length])
      ) as Record<Vigencia, number>)
    },
    organo: {
      cualquiera: porOrgano.length,
      ...(Object.fromEntries(
        ORGANOS.map((o) => [o, porOrgano.filter((n) => n.organo === o).length])
      ) as Record<Organo, number>)
    },
    desde: Object.fromEntries([
      ["cualquiera", porDesde.length],
      ...DESDE_OPCIONES.flatMap((o) =>
        o.valor === null ? [] : [[String(o.valor), porDesde.filter((n) => n.anio >= o.valor!).length]]
      )
    ]) as Record<string, number>,
    anio: Object.fromEntries(
      aniosDisponibles(políticas).map((a) => [a, porAnio.filter((n) => n.anio === a).length])
    ) as Record<number, number>
  };
};

/* ------------------------------------------------------------------ Borrador de «Más filtros» */

/** Lo que edita el panel «Más filtros» mientras está abierto: se aplica todo junto al cerrarlo. */
export type Borrador = Pick<Filtros, "tipo" | "vigencia" | "organo" | "anio">;

export const borradorDe = (f: Filtros): Borrador => ({
  tipo: f.tipo,
  vigencia: f.vigencia,
  organo: f.organo,
  anio: f.anio
});

export const BORRADOR_VACIO: Borrador = borradorDe(FILTROS_VACIOS);

/** Aplica el borrador sobre los filtros vigentes; el texto y «Fecha» no los toca el panel. */
export const aplicarBorrador = (f: Filtros, b: Borrador): Filtros => ({ ...f, ...b });

/* ------------------------------------------------------------------ Paginación */

export type Pagina<T> = {
  items: T[];
  /** Página efectiva, acotada al rango válido. */
  pagina: number;
  paginas: number;
  total: number;
};

export const paginar = <T>(items: readonly T[], pagina: number, tamano = POR_PAGINA): Pagina<T> => {
  const paginas = Math.max(1, Math.ceil(items.length / tamano));
  const actual = Math.min(Math.max(1, Math.floor(pagina) || 1), paginas);
  return {
    items: items.slice((actual - 1) * tamano, actual * tamano),
    pagina: actual,
    paginas,
    total: items.length
  };
};

/* ------------------------------------------------------------------ Relaciones e historial */

const ETIQUETA_SALIENTE: Record<RelacionTipo, string> = {
  deroga: "Deroga a",
  modifica: "Modifica a",
  reglamenta: "Reglamenta a",
  cita: "Cita a"
};

const ETIQUETA_ENTRANTE: Record<RelacionTipo, string> = {
  deroga: "Derogada por",
  modifica: "Modificada por",
  reglamenta: "Reglamentada por",
  cita: "Citada en"
};

export type RelacionVista = {
  etiqueta: string;
  entrante: boolean;
  tipo: RelacionTipo;
  /** La otra punta de la relación. */
  política: Política;
};

/** Todas las relaciones de `política`: primero las salientes (las que ella declara), después las entrantes. */
export const relacionesDe = (política: Política, políticas: readonly Política[]): RelacionVista[] => {
  const salientes = política.relaciones.flatMap((r) => {
    const destino = políticas.find((n) => n.id === r.destino);
    return destino
      ? [{ etiqueta: ETIQUETA_SALIENTE[r.tipo], entrante: false, tipo: r.tipo, política: destino }]
      : [];
  });
  const entrantes = políticas
    .filter((n) => n.id !== política.id)
    .sort((a, b) => a.publicada.localeCompare(b.publicada))
    .flatMap((origen) =>
      origen.relaciones
        .filter((r) => r.destino === política.id)
        .map((r) => ({ etiqueta: ETIQUETA_ENTRANTE[r.tipo], entrante: true, tipo: r.tipo, política: origen }))
    );
  return [...salientes, ...entrantes];
};

export type Hito = { texto: string; fecha: string | null; tono: KapiTimelineTone };

const TONO_ENTRANTE: Record<RelacionTipo, KapiTimelineTone> = {
  deroga: "danger",
  modifica: "warning",
  reglamenta: "info",
  cita: "info"
};

/** Línea de tiempo de la política: suscripción, publicación, cada relación por su fecha, y el estado actual al final. */
export const historialDe = (política: Política, políticas: readonly Política[]): Hito[] => {
  const eventos: Array<Hito & { fecha: string }> = [
    { texto: "Suscripta", fecha: política.suscripta, tono: "primary" },
    { texto: "Publicada", fecha: política.publicada, tono: "primary" },
    ...relacionesDe(política, políticas).map((r) => ({
      texto: `${r.etiqueta} ${citaCorta(r.política)}`,
      fecha: r.entrante ? r.política.publicada : política.publicada,
      tono: r.entrante ? TONO_ENTRANTE[r.tipo] : ("info" as const)
    }))
  ];
  // El orden es estable: a la misma fecha se conserva suscripta → publicada → relaciones.
  eventos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  const def = VIGENCIA_DEF[política.vigencia];
  return [...eventos, { texto: `Estado actual: ${def.label}`, fecha: null, tono: def.tono }];
};

/* ------------------------------------------------------------------ Visor */

export const ZOOM = { min: 50, max: 300, paso: 25, inicial: 100 } as const;

export const acercar = (zoom: number): number => Math.min(ZOOM.max, zoom + ZOOM.paso);
export const alejar = (zoom: number): number => Math.max(ZOOM.min, zoom - ZOOM.paso);
export const puedeAcercar = (zoom: number): boolean => zoom < ZOOM.max;
export const puedeAlejar = (zoom: number): boolean => zoom > ZOOM.min;

/** Mueve la página actual `delta` lugares sin salirse de `1..total`. */
export const moverPagina = (pagina: number, delta: number, total: number): number =>
  Math.min(Math.max(1, pagina + delta), Math.max(1, total));

/** Páginas de la hoja simulada: las del documento de la política, o una genérica armada con sus datos. */
export const paginasDePolitica = (n: Política): DocBloque[][] => {
  if (n.documento && n.documento.length > 0) return n.documento;
  return [
    [
      { clase: "titulo", texto: `${n.tipo.toUpperCase()} ${n.numero}/${n.anio}` },
      { clase: "encabezado", texto: `${n.organo} · Montevideo, ${fechaLarga(n.publicada)}` },
      { clase: "parrafo", texto: `VISTO la necesidad de regular lo siguiente: ${n.titulo.toLowerCase()},` },
      { clase: "encabezado", texto: "RESUELVE:" },
      { clase: "articulo", texto: `ARTÍCULO 1°.- ${n.resumen}` }
    ],
    [
      { clase: "articulo", texto: "ARTÍCULO 2°.- Comuníquese y archívese." },
      ...(n.firmaValida && n.firmante
        ? [{ clase: "cierre" as const, texto: `Firmado digitalmente por ${n.firmante}.` }]
        : [])
    ]
  ];
};

/* ------------------------------------------------------------------ Portada */

/** Cuántas políticas lista «Últimas publicadas» en la portada. */
export const ULTIMAS_MAX = 6;

/** Ejemplos fijos de la portada; el tercero (la cita de la política más reciente) se deriva de los datos. */
export const EJEMPLOS_FIJOS: readonly string[] = ["residencias estudiantiles", "becas"];

/** Las políticas más recientemente publicadas, de la más nueva a la más vieja (a igual fecha, por id). */
export const ultimasPublicadas = (políticas: readonly Política[], max = ULTIMAS_MAX): Política[] =>
  [...políticas]
    .sort((a, b) => b.publicada.localeCompare(a.publicada) || a.id.localeCompare(b.id))
    .slice(0, Math.max(0, max));

/** Ejemplos de búsqueda de la portada: los fijos y la cita de la política más reciente (si la hay). */
export const ejemplosDeBusqueda = (políticas: readonly Política[]): string[] => {
  const [reciente] = ultimasPublicadas(políticas, 1);
  return [...EJEMPLOS_FIJOS, ...(reciente ? [citaCorta(reciente)] : [])];
};

/** Lo que la portada le pasa al buscador por el tercer segmento de la ruta. */
export type BusquedaInicial = { q: string; tipo: FiltroTipo };

/**
 * Serializa una búsqueda para viajar en la ruta (`q=becas&tipo=Resolución`). Sin texto ni tipo da `""`, que
 * es la ruta pelada del buscador. `URLSearchParams` escapa lo que haga falta; `buildHash` lo vuelve a escapar
 * entero y `parseHash` lo desescapa una vez, así que acá siempre se trabaja con el texto crudo.
 */
export const paramBusqueda = ({ q, tipo }: Partial<BusquedaInicial>): string => {
  const p = new URLSearchParams();
  if (q && q.trim() !== "") p.set("q", q.trim());
  if (tipo && tipo !== "todo") p.set("tipo", tipo);
  return p.toString();
};

/**
 * Inversa de `paramBusqueda`. Devuelve `null` si la ruta no trae búsqueda (el buscador arranca con la suya
 * de ejemplo). Un tipo que no existe se ignora: la ruta se puede escribir a mano.
 */
export const busquedaDeParam = (param: string): BusquedaInicial | null => {
  if (param === "") return null;
  const p = new URLSearchParams(param);
  const tipo = p.get("tipo");
  return {
    q: p.get("q") ?? "",
    tipo: TIPOS.find((t) => t === tipo) ?? "todo"
  };
};
