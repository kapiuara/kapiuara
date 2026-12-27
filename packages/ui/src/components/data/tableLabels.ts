/* Textos de las tablas, sin componentes: los importan KapiTable y KapiDataTable sin arrastrarse entre sí. */

/** Nombre de la región del filtro; lo comparten la tabla y `KapiTableFilter` (un solo texto). */
export const TABLE_FILTER_REGION = "Filtro de la tabla";

/** Textos de la tabla (accesibilidad y header de acciones). */
export type KapiTableLabels = {
  /** Contenido sin filas (lo pisa `emptyMessage`). */
  empty: string;
  /** Contenido durante la carga con `loadingRows={0}` (lo pisa `loadingMessage`). */
  loading: string;
  selectAll: string;
  /** Nombre accesible del menú de la cabecera con las condiciones de `selectionPresets`. */
  selectMatching: string;
  /** Checkbox de una fila sin etiqueta propia: "Seleccionar fila 3". */
  selectRow: string;
  /** Checkbox de una fila con etiqueta (`rowLabel` o la primera columna): "Seleccionar Ana". */
  selectRowNamed: string;
  copy: string;
  actions: string;
  moreActions: string;
  sortBy: string;
  /** Opción del «Ordenar por» del modo tarjeta (`mobileCards`) que quita el orden. */
  sortNone: string;
  /** Texto del «Ordenar por» del modo tarjeta mientras no hay orden: un control compacto. */
  sortIdle: string;
  rowsPerPage: string;
  firstPage: string;
  prevPage: string;
  nextPage: string;
  lastPage: string;
  /** Prefijo del nombre accesible de cada número cuando el pie va numerado: "Página 7". */
  page: string;
  expandRow: string;
  /** Cabecera de la columna de expandir: no se ve, la leen los lectores de pantalla. */
  expandColumn: string;
  columns: string;
  /** Buscador del panel "Columnas" (aparece con más de 6 columnas). */
  searchColumns: string;
  /** Grupo del menú "Columnas" que muestra u oculta columnas (solo se titula si también hay fijado). */
  showColumns: string;
  /** Grupo del menú "Columnas" (y acción del encabezado) que fija columnas a la izquierda (`columnPinning`). */
  pinColumns: string;
  /** Grupo del menú "Columnas" (y acción del encabezado) que fija columnas a la derecha (`columnPinning`). */
  pinColumnsRight: string;
  /** Nombre accesible del menú del encabezado (`headerMenu`), seguido del nombre de la columna. */
  columnActions: string;
  /** Menú del encabezado: ordenar de menor a mayor. */
  sortAsc: string;
  /** Menú del encabezado: ordenar de mayor a menor. */
  sortDesc: string;
  /** Menú del encabezado: quitar el orden de la columna. */
  sortClear: string;
  /** Menú del encabezado: soltar una columna fijada. */
  unpinColumn: string;
  /** Menú del encabezado: ocultar la columna. */
  hideColumn: string;
  resizeColumn: string;
  filter: string;
  /** Nombre accesible de la región `role="search"` del filtro. Dos tablas filtrables en la misma
   *  página necesitan nombres distintos para que sus regiones se distingan. Se reenvía tal cual a
   *  `KapiTableFilter`, que define el default. */
  region: string;
  filterPlaceholder: string;
  filterColumn: string;
  filterAll: string;
  /** Conector "N de M": contador del filtro y rango del footer ("1–10 de 42"). */
  of: string;
  exportCsv: string;
  exportXlsx: string;
  /** Botón e ítem del menú contextual que recargan la tabla (`onRefresh`). */
  refresh: string;
  /** Botón de deshacer del aviso «ya extendida al dataset» (`dataset.onClear`). */
  datasetClear: string;
  /** Aviso de oferta del dataset; `{n}` = filas de la página. Lo pisa `dataset.hintLabel`. */
  datasetHint: string;
  /** Aviso de oferta con una sola fila en la página. */
  datasetHintOne: string;
  /** Acción que extiende al dataset; `{n}` = total. Lo pisa `dataset.actionLabel`. */
  datasetAction: string;
  /** Aviso ya extendido; `{n}` = total. Lo pisa `dataset.selectedLabel`. */
  datasetSelected: string;
  /** Aviso ya extendido con un total de una fila. */
  datasetSelectedOne: string;
};

export const DEFAULT_TABLE_LABELS: KapiTableLabels = {
  region: TABLE_FILTER_REGION,
  empty: "Sin resultados",
  loading: "Cargando…",
  selectAll: "Seleccionar todo",
  selectMatching: "Seleccionar por condición",
  selectRow: "Seleccionar fila",
  selectRowNamed: "Seleccionar",
  copy: "Copiar",
  actions: "Acciones",
  moreActions: "Más acciones",
  sortBy: "Ordenar por",
  sortNone: "Sin orden",
  sortIdle: "Ordenar",
  rowsPerPage: "Filas por página",
  firstPage: "Primera página",
  prevPage: "Página anterior",
  nextPage: "Página siguiente",
  lastPage: "Última página",
  page: "Página",
  expandRow: "Expandir fila",
  expandColumn: "Expandir",
  columns: "Columnas",
  searchColumns: "Buscar columna",
  showColumns: "Mostrar",
  pinColumns: "Fijar a la izquierda",
  pinColumnsRight: "Fijar a la derecha",
  columnActions: "Acciones de la columna",
  sortAsc: "Orden ascendente",
  sortDesc: "Orden descendente",
  sortClear: "Quitar orden",
  unpinColumn: "Desfijar",
  hideColumn: "Ocultar columna",
  resizeColumn: "Redimensionar columna",
  filter: "Filtrar tabla",
  filterPlaceholder: "Filtrar…",
  filterColumn: "Columna del filtro",
  filterAll: "Todas",
  of: "de",
  exportCsv: "Exportar CSV",
  exportXlsx: "Exportar Excel",
  refresh: "Recargar",
  datasetClear: "Deshacer",
  datasetHint: "Seleccionaste las {n} de esta página.",
  datasetHintOne: "Seleccionaste la única de esta página.",
  datasetAction: "Seleccionar las {n} del total",
  datasetSelected: "Están seleccionadas las {n} del total.",
  datasetSelectedOne: "Está seleccionada la única del total."
};
