/* Tipos públicos de KapiTable: columnas, contexto, acciones, selección, paginación y props. Viven
   aparte del componente para que las piezas de la tabla (y KapiDataTable) los importen sin ciclos. */
import type { CSSProperties, KeyboardEvent, MouseEvent, ReactNode } from "react";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiMenuItem } from "../overlays/KapiContextMenu";
import type { KapiMenuItemTone, KapiTone } from "../tone";
import type { KapiTextWeight } from "../display/textLogic";
import type { KapiRootProps } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import type { KapiTableLabels } from "./tableLabels";
import type { KapiTableRowAttributes } from "./rowClickLogic";
import type {
  KapiTableColumnPinning,
  KapiTableColumnVisibility,
  KapiTableColumnWidths,
  KapiTableFilterState,
  KapiTableSortState,
  KapiTableSortValue,
  KapiTableSticky
} from "./tableLogic";

/** Valor primitivo de una celda para copiar, filtrar o exportar (`null`/`undefined` = vacío). */
export type KapiTableCellValue = string | number | boolean | Date | null | undefined;

/** Lugar de una columna en la tarjeta de `mobileCards` (`card` de la columna). */
export type KapiTableCardSpot = "title" | "half" | "full" | "hidden";

/** Lo común a toda columna de `KapiTable<T>` (todo salvo `key` y `render`). */
type KapiTableColumnBase<T> = {
  /** Encabezado de la columna. */
  label: ReactNode;
  /**
   * Nombre en texto de la columna, para cuando `label` no es texto (una abreviatura con tooltip, un
   * ícono). La tabla lo usa donde necesita texto: la etiqueta de la fila en la tarjeta del teléfono,
   * el encabezado del CSV, el menú de columnas y los nombres accesibles de ordenar y redimensionar.
   * Con un `label` de texto no hace falta, y el `label` gana.
   */
  textLabel?: string | undefined;
  /** Ancho en px. En columnas `sticky` fija el ancho y el offset de las vecinas fijas. */
  width?: number | undefined;
  /**
   * Clava la columna a un borde: `true` o `"left"` a la izquierda (después de la columna de checkboxes,
   * si hay), `"right"` a la derecha (antes de la columna de acciones, que siempre va última). Con fijado
   * (`columnPinning` o `pinnedColumns`) es el valor inicial y las fijadas se juntan contra su borde.
   */
  sticky?: KapiTableSticky | undefined;
  /** Absorbe el ancho sobrante (permite wrap). Con varias, se lo reparten en partes iguales. */
  flex?: boolean | undefined;
  /**
   * Deja que la celda y el encabezado partan líneas, SIN absorber el ancho sobrante (eso es `flex`).
   * Las celdas son `nowrap`: una columna de texto largo empuja la tabla más ancha que su caja. Con
   * `wrap` la columna cede ancho cuando la tabla no entra, hasta su `width` (que pasa a ser el
   * mínimo) o su palabra más larga. Varias columnas pueden llevarlo; `flex` sigue siendo para una.
   */
  wrap?: boolean | undefined;
  /**
   * Recorta la sangría horizontal de la columna: para una columna de un ícono o un estado corto,
   * donde la sangría normal ocupa más que el contenido.
   */
  tight?: boolean | undefined;
  /**
   * Nivel de sangría de la celda en cada fila (0 = sin sangría; se acota a un entero ≥ 0): para un plan
   * de cuentas o un estado contable en árbol. Cada nivel suma un paso de sangría al inicio.
   */
  indent?: ((row: T) => number) | undefined;
  /** Grosor del texto de las celdas de esta columna (no de su cabecera). Le gana a `cellWeight` de la tabla. */
  weight?: KapiTextWeight | undefined;
  /**
   * Segunda línea de la celda, apagada, debajo del valor: el documento bajo el nombre, la sede bajo
   * la carrera. Devuelve `null`, `undefined`, `false` o `""` para una fila que no la tiene: esa
   * celda se dibuja como siempre. No cambia el orden, la copia ni la exportación de la columna.
   */
  secondary?: ((row: T) => ReactNode) | undefined;
  /**
   * Se ajusta a su contenido y no recibe ancho sobrante (`width: 1%`, sin partir líneas): una columna de
   * acciones o de un código corto que no debe estirarse cuando la tabla es más ancha que sus columnas.
   */
  shrink?: boolean | undefined;
  /**
   * Alineación del contenido de la celda y del encabezado. `start`/`end` siguen la dirección del texto
   * (en RTL, `end` es la izquierda): una columna de números alineada al fin en LTR queda a la derecha y
   * en RTL a la izquierda.
   */
  align?: "start" | "center" | "end" | undefined;
  /** Muestra el botón copiar al hacer hover sobre la celda. */
  copyable?: boolean | undefined;
  /** Valor a copiar (default: `row[key]`). */
  copyValue?: ((row: T) => KapiTableCellValue) | undefined;
  /** Click en el header ordena asc/desc/ninguno. */
  sortable?: boolean | undefined;
  /** Valor por el que se ordena (default: `row[key]`). */
  sortValue?: ((row: T) => KapiTableSortValue) | undefined;
  /** Se puede ocultar desde el menú "Columnas". Default `true`; con `false` nunca se oculta. */
  hideable?: boolean | undefined;
  /** Se puede redimensionar arrastrando el borde. Default: el valor de `resizableColumns`. */
  resizable?: boolean | undefined;
  /**
   * Ancho mínimo (px) al redimensionar. Default 60. Con `flex` vale siempre: si las demás columnas no dejan ese
   * lugar, la tabla se desplaza a lo ancho en vez de aplastarla.
   */
  minWidth?: number | undefined;
  /**
   * Acota la celda a N líneas y recorta con elipsis lo que sobra. Sin esto, una celda larga estira
   * su fila sin límite (con `flex`) o empuja la tabla a lo ancho (sin él).
   *
   * Un listado es para RECORRER: una fila que crece sola rompe el recorrido, y lo rompe de forma
   * impredecible porque el alto pasa a depender de qué le tocó a esa página. Medido en una app
   * real: una fila de 296px al lado de otras de 62.
   *
   * `2` suele ser el número: con UNA sola línea, dos valores que comparten prefijo se cortan en el
   * mismo punto y se leen idénticos, así que la columna deja de distinguir.
   */
  clamp?: number | undefined;
  /**
   * Cuántas columnas ocupa la celda de ESTA columna en una fila (`undefined` o `1` = una). Las columnas
   * que tapa a su derecha no dibujan celda en esa fila: sirve para un renglón de sección («ACTIVO») que
   * recorre toda la fila, o para un subtotal que se lee mejor ancho. Se acota a las columnas visibles
   * que quedan y no cruza una columna fijada (`sticky`): la fijada conserva su celda, y una columna
   * fijada tampoco se expande.
   */
  colSpan?: ((row: T) => number | undefined) | undefined;
  /** Entra en el filtro de la tabla (en "Todas" y en el selector de columna). Default `true`. */
  filterable?: boolean | undefined;
  /** Texto con el que compara el filtro, p. ej. para celdas que muestran un badge (default: `row[key]`). */
  filterValue?: ((row: T) => KapiTableCellValue) | undefined;
  /** Valor exportado al CSV y a Excel (default: `copyValue` o `row[key]`). */
  csvValue?: ((row: T) => KapiTableCellValue) | undefined;
  /**
   * Con `mobileCards`, qué lugar toma en la tarjeta: `title` es el encabezado (sin rótulo), `half` comparte renglón
   * con otro dato si los dos entran, `full` va sola en el suyo y `hidden` no se muestra. No cambia la tabla.
   */
  card?: KapiTableCardSpot | undefined;
  /**
   * Con `mobileCards`, orden del dato en la tarjeta: menor va antes, y sin valor es 0 (`-1` lo adelanta a todos).
   * Es sólo visual: un lector de pantalla sigue el orden de las columnas.
   */
  cardOrder?: number | undefined;
};

/**
 * Una celda del pie de `KapiTable` (`footer`). Las celdas de una fila se reparten de izquierda a derecha
 * sobre las columnas visibles; la columna de checkboxes, la del expansor y la de acciones no cuentan: se
 * rellenan solas.
 */
export type KapiTableFooterCell = {
  /** Contenido de la celda (un total, una etiqueta, un nodo). */
  content: ReactNode;
  /**
   * Cuántas columnas ocupa (`1` por defecto). Se acota a las columnas visibles que quedan en la fila;
   * si cruza una columna fijada (`sticky`), esa celda no queda fija.
   */
  colSpan?: number | undefined;
  /**
   * `key` de la columna donde empieza la celda. Sin esto, empieza donde terminó la anterior. Con esto el
   * total sigue bajo su columna aunque se oculten otras; si la columna está oculta, la celda no se dibuja.
   */
  column?: string | undefined;
  /** Alineación del contenido. Default: la de la columna donde empieza la celda. */
  align?: KapiTableColumnBase<never>["align"] | undefined;
  /**
   * Dibuja un `<th scope="row">` en vez de un `<td>`: la etiqueta de la fila («Total activo»), que
   * así queda asociada por los lectores de pantalla a las cifras que la acompañan.
   */
  header?: boolean | undefined;
};

/** Una fila del pie: sus celdas, de izquierda a derecha. */
export type KapiTableFooterRow = ReadonlyArray<KapiTableFooterCell>;

/**
 * Columna de `KapiTable<T>`. Sin `render`, `key` tiene que ser una propiedad de la fila (es lo que se
 * muestra, y un error de tipeo no compila); con `render`, `key` es un identificador libre.
 */
export type KapiTableColumn<T> = KapiTableColumnBase<T> &
  (
    | {
        /** Propiedad de la fila que se muestra; también identifica la columna. */
        key: keyof T & string;
        /** Sin `render`, la celda muestra `row[key]`. */
        render?: undefined;
      }
    | {
        /** Identifica la columna (anchos, visibilidad, orden, filtro). */
        key: string;
        /** Contenido de la celda. */
        render: (row: T) => ReactNode;
      }
  );

/**
 * Lo que la persona ve en la tabla en este momento. Lo reciben `onRefresh`, cada `toolbarActions` y
 * `toolbar` como función, para pedirle al servidor exactamente esa vista (exportar a PDF o Excel,
 * recargar con los mismos filtros…).
 */
export type KapiTableContext<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>> = {
  /** Columnas visibles, en el orden en que se ven (las fijadas incluidas). */
  columns: KapiTableColumn<T>[];
  /** Claves de las columnas ocultas. */
  hiddenColumns: string[];
  /** Anchos que el usuario fijó al redimensionar (px por clave). */
  columnWidths: KapiTableColumnWidths;
  /** Columnas fijadas por borde. */
  pinnedColumns: KapiTableColumnPinning;
  /** Orden actual (`null` sin orden). */
  sort: KapiTableSortState | null;
  /** Filtro de texto actual. */
  filter: KapiTableFilterState;
  /** Ids seleccionados. */
  selectedIds: T[K][];
  /** Filas filtradas y ordenadas como se ven (con paginación, la página visible). */
  rows: T[];
  /** Paginación actual, o `null` si la tabla no pagina. */
  pagination: { page: number; pageSize: number; total: number } | null;
};

/**
 * Acción de la barra o del menú: recibe el contexto visible y una señal que se aborta si la tabla se
 * desmonta. Si devuelve una promesa, el botón queda ocupado (spinner, sin doble disparo) hasta que
 * termine; si la promesa falla, se libera y el error va a la consola.
 */
export type KapiTableActionHandler<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>> = (
  context: KapiTableContext<T, K>,
  options: { signal: AbortSignal }
) => unknown;

/** Ítem de un desplegable de `toolbarActions`: una acción, un separador o un título de sección. */
export type KapiTableActionItem<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>> =
  | { sep: true }
  | { header: string }
  | {
      /** Identificador estable del ítem. */
      id: string;
      /** Texto del ítem. */
      label: string;
      /** Ícono antes del texto. */
      icon?: ReactNode;
      /** Color del ítem: `danger` lo marca como acción destructiva. */
      tone?: KapiMenuItemTone | undefined;
      /** Lo deshabilita. */
      disabled?: boolean | undefined;
      /** Qué hace al elegirlo. */
      onAction: KapiTableActionHandler<T, K>;
    };

/** Botón de la barra de la tabla (`toolbarActions`): con `onAction` es un botón; con `items`, un desplegable. */
export type KapiTableAction<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>> = {
  /** Identificador estable (también es la clave de su estado "ocupado"). */
  id: string;
  /** Texto del botón. */
  label: string;
  /** Ícono antes del texto (se reemplaza por un spinner mientras corre). */
  icon?: ReactNode;
  /** Lo deshabilita; como función se decide con el contexto (por ejemplo, sin selección). */
  disabled?: boolean | ((context: KapiTableContext<T, K>) => boolean) | undefined;
} & (
  | { onAction: KapiTableActionHandler<T, K>; items?: never | undefined }
  | { items: KapiTableActionItem<T, K>[]; onAction?: never | undefined }
);

/** Opciones de "Exportar CSV". */
export type KapiTableCsvOptions<T = never> = {
  /** Nombre del archivo (se agrega `.csv` si falta). Default `"tabla.csv"`. */
  fileName?: string | undefined;
  /** Separador de campos. Default `","`. */
  separator?: string | undefined;
  /**
   * Filas a exportar en vez de las que muestra la tabla (p. ej. el conjunto completo cuando la tabla
   * recibe solo una página). Se exportan tal cual, en ese orden; una función se llama al exportar.
   * Sin esta opción, las filas filtradas y ordenadas que recibe la tabla.
   */
  rows?: ReadonlyArray<T> | (() => ReadonlyArray<T>) | undefined;
};

/** Opciones de `exportXlsx`. */
export type KapiTableXlsxOptions<T = never> = Pick<KapiTableCsvOptions<T>, "rows"> & {
  /** Nombre del archivo (se agrega `.xlsx` si falta). @default "tabla" */
  fileName?: string | undefined;
  /** Nombre de la hoja. @default "Datos" */
  sheetName?: string | undefined;
  /** No se pudo armar el archivo (p. ej. sin conexión al cargar el código). Sin ella, el error llega a la consola. */
  onError?: ((error: unknown) => void) | undefined;
};

/** Lo común a toda condición del menú de selección. */
type KapiTableSelectionPresetCommon = {
  /** Identificador estable de la condición. */
  id: string;
  /** Texto del ítem en el menú. */
  label: string;
  /** Ícono (lucide-react) antes del texto. Con `pending` lo reemplaza un indicador de carga. */
  icon?: ReactNode | undefined;
  /**
   * «El número todavía no llegó»: deshabilita el ítem, lo anuncia como cargando y lo muestra **sin**
   * su contador, porque un número a medio traer sería mentira. El `await` es del consumidor.
   */
  pending?: boolean | undefined;
};

/**
 * Una condición con nombre del menú de selección de la cabecera ("Presentada", "Demoradas"…).
 *
 * Dos formas excluyentes. La local cuenta y resuelve con las filas que la tabla conoce. La remota
 * existe porque un número que NO sale de esas filas tampoco puede resolverse con esas filas: si el
 * contador lo da el servidor, el clic también es del consumidor, o el menú mostraría 1240 y
 * seleccionaría 12. La tabla no hace ningún pedido ni espera nada: el consumidor resuelve y la tabla
 * sólo muestra (`count`, `pending`).
 */
export type KapiTableSelectionPreset<T> =
  | (KapiTableSelectionPresetCommon & {
      /** Decide si una fila cumple la condición. Las filas que `isRowSelectable` rechaza nunca se seleccionan. */
      match: (row: T) => boolean;
      /** No existe en una condición local: el número sale de contar las filas con `match`. */
      count?: undefined;
      /** No existe en una condición local: elegirla tilda las filas que cumplen `match`. */
      onSelect?: undefined;
    })
  | (KapiTableSelectionPresetCommon & {
      /** Total que cumple la condición fuera de la tabla (p. ej. el que contestó el servidor); se muestra tal cual. */
      count: number;
      /** Resuelve la selección. La tabla no toca `selectedIds` por esta vía: el modo es del consumidor. */
      onSelect: () => void;
      /** No existe en una condición remota: la tabla no cuenta filas para ella. */
      match?: undefined;
    });

/**
 * «Seleccionar todo el dataset»: la tabla ofrece el gesto y el número; el consumidor es dueño del
 * significado. `selectedIds` sigue siendo «exactamente estos ids» y la tabla nunca lo toca por esta vía.
 */
export type KapiTableDataset = {
  /** Filas del dataset completo, más allá de las que la tabla recibe. Típicamente el mismo `total` de `pagination`. */
  total: number;
  /** Se llama al aceptar extender la selección al dataset completo. La tabla NO toca `selectedIds`: el estado «todas» es del consumidor. */
  onSelect: () => void;
  /** `true` cuando el consumidor ya extendió la selección al dataset. */
  selected?: boolean | undefined;
  /** Vuelve a la selección que la tabla tiene. Sin esto el aviso extendido no ofrece deshacer. */
  onClear?: (() => void) | undefined;
  /** Texto del aviso de oferta. Default `datasetHintLabel`. */
  hintLabel?: ((shown: number, total: number) => string) | undefined;
  /** Texto de la acción que extiende. Default `datasetActionLabel`. */
  actionLabel?: ((total: number) => string) | undefined;
  /** Texto del aviso ya extendido. Default `datasetSelectedLabel`. */
  selectedLabel?: ((total: number) => string) | undefined;
};

/** Paginación presentacional: la tabla NO recorta `rows`, el padre pasa la página actual. */
export type KapiTablePagination = {
  /** Modo servidor (el de siempre, sin `mode`): el padre corta las filas. Para que la tabla corte, `mode: "client"`. */
  mode?: "server" | undefined;
  /** Página actual (desde 1). */
  page: number;
  pageSize: number;
  /** Total de filas (de todas las páginas). */
  total: number;
  onPageChange: (page: number) => void;
  /** Con `onPageSizeChange`, muestra el selector de filas por página. */
  pageSizeOptions?: readonly number[] | undefined;
  onPageSizeChange?: ((size: number) => void) | undefined;
  /**
   * Muestra los botones de primera y última página junto a anterior y siguiente.
   * @default true
   */
  showEdges?: boolean | undefined;
  /**
   * `range` dibuja "3 / 20"; `numbered`, la tira de números de página.
   * @default "range"
   */
  variant?: "range" | "numbered" | undefined;
  /**
   * Páginas vecinas a cada lado de la actual (sólo `numbered`).
   * @default 1 (0 en pantalla angosta, ≤767px)
   */
  siblings?: number | undefined;
};

/**
 * Paginación del lado del cliente: `rows` trae TODAS las filas y la tabla filtra, ordena y después corta
 * la página. La página se acota sola si las filas se achican y vuelve a la 1 cuando cambia el filtro de la
 * tabla o el tamaño de página. «Seleccionar todo» marca la página visible, igual que en el modo servidor
 * (para todo el conjunto, `dataset`). El CSV exporta todas las filas filtradas y ordenadas.
 */
export type KapiTableClientPagination = {
  /** La tabla corta la página. */
  mode: "client";
  /** Página actual (desde 1); con ella, la página es controlada. */
  page?: number | undefined;
  /** Página inicial sin controlar. @default 1 */
  defaultPage?: number | undefined;
  /** Se llama con la página nueva (pie, filtro nuevo o página acotada). */
  onPageChange?: ((page: number) => void) | undefined;
  /** Filas por página; con ella, el tamaño es controlado. */
  pageSize?: number | undefined;
  /** Filas por página sin controlar. @default 10 */
  defaultPageSize?: number | undefined;
  /** Se llama con el tamaño elegido en el selector. */
  onPageSizeChange?: ((pageSize: number) => void) | undefined;
  /** Opciones del selector de filas por página; sin ellas no se muestra. */
  pageSizeOptions?: readonly number[] | undefined;
  /**
   * Muestra los botones de primera y última página junto a anterior y siguiente.
   * @default true
   */
  showEdges?: boolean | undefined;
  /**
   * `range` dibuja "3 / 20"; `numbered`, la tira de números de página.
   * @default "range"
   */
  variant?: "range" | "numbered" | undefined;
  /**
   * Páginas vecinas a cada lado de la actual (sólo `numbered`).
   * @default 1 (0 en pantalla angosta, ≤767px)
   */
  siblings?: number | undefined;
};

/** Partes de `KapiTable` que acepta `classNames`: `root`, `toolbar`, `scrollArea`, `table` y `pagination`. */
export type KapiTableClassNames = KapiClassNames<"table">;

/** `className`/`style`/`id` (`KapiRootProps`) van a la carcasa `.kapi-table-shell` (herramientas + tabla + pie). */
/**
 * Lo que puede ser el valor de una fila que la identifica. Es `string | number` y no `unknown` a
 * propósito: un id viaja a la URL, entra en un `Set` y se compara por identidad, y una fecha o un
 * objeto fallan las tres cosas en silencio.
 */
export type KapiTableKey = string | number;

/**
 * Las claves de `T` que SIRVEN como identificador: las que valen `string | number`.
 *
 * Es el default de `K`, y ése es el punto. `KapiTable` infiere `K` de `keyField`… pero sólo si el
 * consumidor no escribe ningún argumento de tipo: TypeScript no infiere «el resto», así que al
 * escribir uno —que es lo natural, porque `columns` ya pide el tipo de la fila— los demás caen a
 * su default. Con el default viejo, `keyof T`, `selectedIds` pasaba a ser la unión de TODOS los
 * campos de la fila: con una fila que tiene un `Date`, los ids quedaban `string | number | Date` y
 * un estado `number[]` dejaba de tipar sin que se entendiera por qué.
 *
 * Acotando el default a las claves identificables, el peor caso es `string | number` —que es lo
 * que un id puede ser— en vez de la fila entera. De paso, `keyField` deja de aceptar una columna
 * que nunca pudo ser clave.
 */
export type KapiTableKeyField<T> = {
  [P in keyof T]-?: T[P] extends KapiTableKey ? P : never;
}[keyof T];

/**
 * Salida de escape de `keyField`: la clave de una fila calculada, en vez de leída de una propiedad.
 *
 * Por qué hace falta. `keyField` se tipa con `KapiTableKeyField<T>`, que es un tipo condicional
 * sobre `T`. Eso está bien y se queda: con un `T` concreto impide elegir una columna que no sirve
 * como id. Pero un **wrapper genérico** —`const MiTabla = <T,>(props) => <KapiTable<T> … />`, que es
 * lo primero que hace cualquier app para fijar sus defaults— tiene un `T` sin resolver, y entonces
 * TypeScript no puede evaluar el condicional y rechaza hasta un `keyof T & string`. El componente
 * quedaba inenvolvible, que para un design system es un problema de uso, no de tipos.
 *
 * Esta prop no depende de ningún condicional sobre `T`, así que atraviesa un wrapper genérico sin
 * pelear. Y sirve para el otro caso que `keyField` no puede cubrir: una fila cuyo id es opcional o
 * `null`, donde el tipo colapsa a `never` —con razón, porque una clave vacía rompe la selección, la
 * expansión y las keys de React—, pero el consumidor sí sabe derivar una clave estable.
 *
 * **No recibe el índice, y es a propósito.** La primera versión lo pasaba, y eso invitaba a una clave
 * posicional que está rota de dos maneras. La primera, medida: el índice que cada llamador tiene a
 * mano es de una lista DISTINTA —la filtrada por `isRowSelectable` en la selección, la del preset en
 * los presets, la de la página al dibujar, la cruda en el aviso—, así que «seleccionar todo» elegía
 * ids que las filas dibujadas no tenían. La segunda es de fondo: una clave por posición deja de
 * identificar a la fila apenas se ordena, se filtra o se pagina, que es exactamente para lo que una
 * tabla existe. Si el id hay que derivarlo, se deriva de los DATOS de la fila.
 *
 * Lo que NO afloja: el aviso de desarrollo de claves repetidas o vacías mide las claves que la tabla
 * usa de verdad, vengan de donde vengan. La salida es de tipos, no de seguridad.
 */
export type KapiTableGetRowKey<T> = (row: T) => KapiTableKey;

export type KapiTableProps<
  T,
  K extends KapiTableKeyField<T> = KapiTableKeyField<T>
> = KapiRootProps<HTMLDivElement> & {
  /** Definición de columnas (clave, encabezado, render, orden, filtro, ancho…). */
  columns: ReadonlyArray<KapiTableColumn<T>>;
  /** Filas a mostrar. */
  rows: ReadonlyArray<T>;
  /** Propiedad con el id único de la fila. Default `"id"`. */
  keyField?: K | undefined;
  /**
   * Calcula la clave de cada fila, en vez de leerla de una propiedad. Gana sobre `keyField`.
   *
   * Es la salida para un wrapper genérico —donde `T` no está resuelto y el tipo de `keyField` no se
   * puede evaluar— y para una fila cuyo id es opcional o `null`. Deriva la clave de los DATOS de la
   * fila: no recibe el índice a propósito, porque una clave por posición deja de identificar a la
   * fila al ordenar o filtrar. El aviso de claves repetidas o vacías sigue midiendo las que salen
   * de acá.
   */
  getRowKey?: KapiTableGetRowKey<T> | undefined;
  /**
   * Alto máximo del área con scroll. Por defecto `58vh`, y ninguno cuando la tabla se ve como tarjetas
   * (`mobileCards`): ahí scrollea la página. Se ignora con `fill`.
   */
  maxHeight?: CSSProperties["maxHeight"];
  /**
   * Ocupa el 100% del alto del padre (que debe tener alto definido): el área de filas se estira y
   * scrollea internamente, y el footer queda fijo abajo. Con `fill`, `maxHeight` se ignora.
   */
  fill?: boolean | undefined;
  /**
   * Sólo con `fill`: alto mínimo del área de filas (un número son px; un largo CSS va tal cual), para
   * que la tabla no quede aplastada cuando el padre es bajo (un teléfono, un panel corto). Por debajo
   * de ese alto la tabla deja de encogerse y scrollea la página. Sin valor, el piso por defecto: cinco
   * objetivos táctiles (`--kapi-tap`), el encabezado y unas cuatro filas.
   */
  minHeight?: number | string | undefined;
  /**
   * Título de la tabla, como `<caption>`: es su nombre accesible y lo anuncia un lector de pantalla
   * al entrar. No se ve (recortado, no oculto); si el título ya está a la vista, va `aria-labelledby`.
   */
  caption?: ReactNode;
  /** Nombre accesible de la tabla. Va al `<table>`, no a la caja de afuera. */
  "aria-label"?: string | undefined;
  /** Id del elemento que nombra la tabla (su título a la vista). Va al `<table>`. */
  "aria-labelledby"?: string | undefined;
  /**
   * Pie de la tabla: una o varias filas de totales que quedan fijas abajo del área con scroll. Una
   * función recibe lo que se ve en este momento (`rows` ya filtradas y ordenadas, la página visible con
   * paginación) para calcular el total de lo que la persona tiene delante. No se dibuja mientras carga.
   * No lo cuentan la selección, el CSV ni la paginación: es presentación.
   */
  footer?:
    | ReadonlyArray<KapiTableFooterRow>
    | ((context: KapiTableContext<T, K>) => ReadonlyArray<KapiTableFooterRow>)
    | undefined;
  /** Dónde se muestra la barra de acciones masivas: arriba (estilo Gmail) o abajo. Default `"bottom"`. */
  bulkActionsPlacement?: "top" | "bottom" | undefined;
  /** Textos fijos de la tabla (selección, paginación, columnas, filtro…). */
  labels?: KapiLabelsOverride<KapiTableLabels> | undefined;
  /**
   * Clases por parte: `classNames={{ toolbar: "mi-barra", table: "mi-tabla" }}`. Se suman a las propias,
   * sin reemplazarlas. `root` es la carcasa (lo mismo que `className`), `scrollArea` el contenedor con
   * scroll, `table` el `<table>` y `pagination` el pie de paginación. Cada parte además lleva
   * `data-slot="table-<parte>"`: las filas y celdas se alcanzan desde ahí (`[data-slot="table-table"] th`).
   */
  classNames?: KapiTableClassNames | undefined;
  /**
   * Contenido propio en la zona de herramientas, después del filtro y antes de CSV y columnas. Abre la
   * zona aunque no haya filtro ni CSV ni columnas; `null`, `undefined` o `false` no muestran nada.
   */
  toolbar?: ReactNode | ((context: KapiTableContext<T, K>) => ReactNode) | undefined;
  /**
   * Sin filtro propio (`filterable`), y con un `KapiFilterBar` justo antes de la tabla (hermano
   * anterior en el DOM), las herramientas de la tabla (columnas, CSV, recargar, `toolbar`,
   * `toolbarActions`) van al final de la fila de esa barra en vez de quedar solas en un renglón
   * propio. `false` las deja siempre arriba de la tabla. @default true
   */
  dockTools?: boolean | undefined;
  /**
   * Botones propios de la barra, antes de Recargar, CSV y columnas: async (spinner mientras corre) o
   * desplegables con `items` (separadores y títulos incluidos). Reciben el contexto visible.
   */
  toolbarActions?: readonly KapiTableAction<T, K>[] | undefined;
  /**
   * Muestra "Recargar" en la barra y en el menú contextual de la tabla. Recibe el contexto visible y una
   * señal; mientras la promesa no termina, el botón queda ocupado.
   */
  onRefresh?: KapiTableActionHandler<T, K> | undefined;
  /** Columna de acciones: contenido custom por fila (botones). */
  actions?: ((row: T) => ReactNode) | undefined;
  /** Agrega el botón ⋯ en la columna de acciones, con estos ítems. */
  rowMenu?: ((row: T) => readonly KapiMenuItem[]) | undefined;
  /** Menú contextual de la tabla (doble click derecho). */
  contextMenu?: readonly KapiMenuItem[] | undefined;
  /** Se llama tras copiar una celda. */
  onCopy?: ((value: unknown) => void) | undefined;
  /** Columna de checkboxes. */
  selectable?: boolean | undefined;
  /** Con `selectable`: click en cualquier parte de la fila alterna la selección. */
  rowSelect?: boolean | undefined;
  /**
   * Con `selectable`: etiqueta de la fila para el nombre accesible de su checkbox ("Seleccionar {etiqueta}").
   * Default: el texto de la primera columna visible si es texto/número; si no, "Seleccionar fila N".
   */
  rowLabel?: ((row: T) => string) | undefined;
  /** Selección controlada. Sin esta prop la tabla maneja su propio estado. */
  selectedIds?: ReadonlyArray<T[K]> | undefined;
  /** Selección inicial sin controlar (sin `selectedIds`): después la tabla guarda la que elija el usuario. */
  defaultSelectedIds?: ReadonlyArray<T[K]> | undefined;
  /** Recibe los ids seleccionados cada vez que cambia la selección (controlada o no). */
  onSelectedIdsChange?: ((ids: Array<T[K]>) => void) | undefined;
  /** Con `selectable` y selección no vacía: barra sticky de acciones masivas con las acciones que devuelve esta función. La barra es densa: pasale `size="sm"` a los controles para que queden a la altura de su "Limpiar". */
  bulkActions?: ((ctx: { ids: Array<T[K]>; clear: () => void }) => ReactNode) | undefined;
  /** Con `selectable`: Shift+clic selecciona (o deselecciona) el rango desde la última fila tildada. Default `true`. */
  rangeSelect?: boolean | undefined;
  /**
   * Con `selectable`: condiciones con nombre en un menú junto al checkbox de la cabecera. Elegir una deja
   * seleccionadas exactamente las filas que la cumplen entre las que la tabla recibe; lo seleccionado fuera
   * de ellas (otra página, otra búsqueda) se conserva. Una condición sin coincidencias queda deshabilitada.
   * Cada ítem muestra cuántas filas cumple: «Presentada (12)». Es exactamente lo que va a seleccionar el clic,
   * así que cuenta las filas que la tabla TIENE (ya filtradas y seleccionables), no las del dataset completo:
   * con `manualFilter`, paginación o filas que vienen del servidor, el número es el de la página o el
   * resultado recibido. Una condición sin filas muestra «(0)».
   */
  selectionPresets?: ReadonlyArray<KapiTableSelectionPreset<NoInfer<T>>> | undefined;
  /**
   * Renderiza sólo las filas visibles. Con alto fijo (`rowHeight` en px) o variable (`rowHeight="auto"`: cada
   * fila se mide al dibujarse).
   */
  virtual?: boolean | undefined;
  /**
   * Alto de fila para `virtual`: px fijos, o `"auto"` para medir cada fila (contenido de alto variable,
   * filas expandibles).
   * @default 46
   */
  rowHeight?: number | "auto" | undefined;
  /**
   * Con `virtual` y `rowHeight="auto"`: alto estimado en px de una fila que todavía no se midió. Cuanto más
   * se acerque al real, menos salta la barra de scroll.
   * @default 46
   */
  estimatedRowHeight?: number | undefined;
  /** Orden controlado (`null` = sin orden). Sin esta prop la tabla maneja su propio estado. */
  sort?: KapiTableSortState | null | undefined;
  /** Orden inicial sin control. */
  defaultSort?: KapiTableSortState | null | undefined;
  /** Se llama al cambiar el orden desde el header. */
  onSortChange?: ((sort: KapiTableSortState | null) => void) | undefined;
  /** No reordena localmente (el servidor ya ordenó); el header igual emite `onSortChange`. */
  manualSort?: boolean | undefined;
  /**
   * Footer de paginación. Sin `mode`, modo servidor (presentacional: el padre pasa la página); con
   * `mode: "client"`, la tabla ordena y corta la página de `rows` (`KapiTableClientPagination`).
   */
  pagination?: KapiTablePagination | KapiTableClientPagination | undefined;
  /**
   * Con `pagination={{ mode: "client" }}` y filtros que resuelve la app: un texto que los identifica. Al
   * cambiar, la tabla vuelve a la página 1, como con su propio filtro.
   */
  resetPageKey?: string | undefined;
  /**
   * Ofrece extender la selección al dataset completo (modelo Gmail): con todo lo que la tabla tiene
   * seleccionado y más filas afuera, aparece una franja «Seleccionaste las 10 de esta página» con la
   * acción «Seleccionar las 1.234 del total». Aceptar es un modo, no una lista de ids: la tabla sólo
   * avisa con `dataset.onSelect` y `selectedIds` no cambia; el estado «todas» lo resuelve el consumidor.
   */
  dataset?: KapiTableDataset | undefined;
  /** Reemplaza las filas por un estado de carga. */
  loading?: boolean | undefined;
  /**
   * Las filas a la vista quedaron viejas mientras llegan las nuevas (otra página, otro filtro): se
   * atenúan y la tabla avisa `aria-busy`, sin cambiarlas por el esqueleto de `loading`, que haría
   * saltar el alto. Para una recarga en segundo plano. Con `filterable`, el buscador del toolbar muestra
   * su spinner (y a los 150 ms corre una barra fina en el borde de arriba), igual que con `loading`.
   */
  stale?: boolean | undefined;
  /** Cantidad de filas skeleton durante la carga. Default: el `pageSize` del paginado, para que el esqueleto ocupe el mismo alto que los datos que vienen y no haya salto; sin paginado, 5. Con `0` se muestra el spinner con `loadingMessage`. */
  loadingRows?: number | undefined;
  /** Envuelve la tabla (y su paginación) en una card. Default `false`. */
  card?: boolean | undefined;
  /** Contenido cuando no hay filas. Default `labels.empty` ("Sin resultados"); `null` no muestra nada. */
  emptyMessage?: ReactNode;
  /** Contenido durante la carga. Default `labels.loading` ("Cargando…"); `null` no muestra nada. */
  loadingMessage?: ReactNode;
  /** Con `selectable`: define qué filas se pueden seleccionar (default: todas). */
  isRowSelectable?: ((row: T) => boolean) | undefined;
  /** Fila expandible: contenido que se muestra bajo la fila. Con `virtual`, sólo con `rowHeight="auto"`. */
  renderSubComponent?: ((row: T) => ReactNode) | undefined;
  /**
   * Con `renderSubComponent`: qué filas se pueden expandir (por defecto, todas). Las demás no llevan
   * botón y conservan el lugar de la columna.
   */
  isRowExpandable?: ((row: T) => boolean) | undefined;
  /** Expansión controlada. Sin esta prop la tabla maneja su propio estado. */
  expandedIds?: ReadonlyArray<T[K]> | undefined;
  /** Filas expandidas al inicio sin controlar (sin `expandedIds`). */
  defaultExpandedIds?: ReadonlyArray<T[K]> | undefined;
  /** Recibe los ids expandidos cada vez que cambia la expansión (controlada o no). */
  onExpandedIdsChange?: ((ids: Array<T[K]>) => void) | undefined;
  /** `card`: filas blandas y espaciadas, look de listado. Sólo visual; no cambia el comportamiento. Es la FORMA de la tabla, no la densidad del sistema: ésa es `density` de `KapiRoot`/`KapiShell` y se combinan. */
  density?: "default" | "card" | undefined;
  /** Resalta la fila al pasar el mouse (fondo tenue). Opt-in: apagado por defecto. */
  rowHover?: boolean | undefined;
  /**
   * Grosor del texto de las celdas del cuerpo. Sin la prop quedan en seminegrita. No cambia la cabecera
   * ni el pie; una columna con `weight` le gana.
   */
  cellWeight?: KapiTextWeight | undefined;
  /** Muestra el botón "Columnas" (menú para mostrar/ocultar columnas `hideable`). */
  columnToggle?: boolean | undefined;
  /** Visibilidad controlada (`key → mostrada`; ausente = visible). Sin esta prop la tabla maneja su estado. */
  columnVisibility?: KapiTableColumnVisibility | undefined;
  /** Visibilidad inicial sin control. */
  defaultColumnVisibility?: KapiTableColumnVisibility | undefined;
  /** Se llama al mostrar u ocultar columnas. */
  onColumnVisibilityChange?: ((visibility: KapiTableColumnVisibility) => void) | undefined;
  /** Suma al menú "Columnas" fijar columnas a la izquierda o a la derecha: el usuario elige cuáles y dónde. */
  columnPinning?: boolean | undefined;
  /**
   * Columnas fijadas controladas, por borde (`{ left, right }`; manda sobre `sticky`). Se dibujan las de
   * la izquierda, las libres y las de la derecha, cada grupo en el orden de `columns`; la de acciones
   * va siempre última. Sin esta prop la tabla maneja su estado.
   */
  pinnedColumns?: { readonly left: readonly string[]; readonly right: readonly string[] } | undefined;
  /** Fijadas iniciales sin control. Default: las columnas `sticky`, por lado. */
  defaultPinnedColumns?: { readonly left: readonly string[]; readonly right: readonly string[] } | undefined;
  /** Se llama al fijar, soltar o cambiar de lado una columna, con las claves fijadas por borde. */
  onPinnedColumnsChange?: ((pinned: KapiTableColumnPinning) => void) | undefined;
  /**
   * Click derecho (o tecla de menú) en un encabezado: atajos para ordenar, fijar (`columnPinning`) y
   * ocultar (`columnToggle`) esa columna, con los mismos estados y callbacks que el header y el menú
   * "Columnas". Un click derecho que arrastra sigue moviendo el scroll y no abre nada.
   */
  headerMenu?: boolean | undefined;
  /** Habilita el redimensionado por arrastre en todas las columnas (salvo `resizable: false`). */
  resizableColumns?: boolean | undefined;
  /** Anchos controlados (`key → px`). Sin esta prop la tabla maneja su estado. */
  columnWidths?: KapiTableColumnWidths | undefined;
  /** Anchos iniciales sin control. */
  defaultColumnWidths?: KapiTableColumnWidths | undefined;
  /** Se llama al soltar un redimensionado, con los anchos confirmados. */
  onColumnWidthsChange?: ((widths: KapiTableColumnWidths) => void) | undefined;
  /**
   * Filtro de la tabla: un campo de texto y, al lado, la columna donde buscar ("Todas" por defecto =
   * columnas visibles con `filterable` distinto de `false`). Cada palabra tiene que aparecer en alguna
   * de esas columnas, sin distinguir mayúsculas ni acentos. Con filtro activo muestra "N de M".
   */
  filterable?: boolean | undefined;
  /**
   * Con `filterable`, muestra el selector de columna junto al buscador. Con `false` queda sólo el campo
   * (una API que busca con un único parámetro de texto, junto con `manualFilter`).
   * @default true
   */
  filterColumnSelect?: boolean | undefined;
  /**
   * Filtro controlado (`column: null` = todas). Sin esta prop la tabla maneja su estado. Filtra aunque
   * no haya `filterable`: así el campo de búsqueda puede ser el `search` de un `KapiFilterBar` vecino,
   * con las acciones y los filtros, y las herramientas de la tabla se suman a esa fila (`dockTools`).
   */
  filter?: KapiTableFilterState | undefined;
  /** Filtro inicial sin control. */
  defaultFilter?: KapiTableFilterState | undefined;
  /** Se llama al cambiar el filtro (con `manualFilter`, con debounce mientras se tipea). */
  onFilterChange?: ((filter: KapiTableFilterState) => void) | undefined;
  /** Modo servidor: no filtra localmente; sólo emite `onFilterChange` (para backends paginados). */
  manualFilter?: boolean | undefined;
  /** Debounce (ms) del texto con `manualFilter`. Default 300. */
  filterDebounce?: number | undefined;
  /**
   * Botón "Exportar CSV": baja las filas filtradas y ordenadas con las columnas visibles (o las `rows`
   * de las opciones, para exportar todo cuando la tabla recibe solo una página).
   */
  exportCsv?: boolean | KapiTableCsvOptions<T> | undefined;
  /**
   * Botón "Exportar Excel": lo mismo que `exportCsv` en un `.xlsx`, con el encabezado fijo y en negrita. Los
   * números, las fechas (`Date`) y los sí o no llegan como tales. El código se carga al apretarlo.
   */
  exportXlsx?: boolean | KapiTableXlsxOptions<T> | undefined;
  /**
   * Modo tarjeta automático: cuando la tabla mide menos de 600px de ancho (mobile o un panel
   * angosto), cada fila se muestra como una tarjeta con "columna: valor". No aplica con `virtual`. Las
   * columnas ordenables se ordenan con un único «Ordenar por» (select + botón de dirección) arriba de
   * las tarjetas, no con una píldora por columna. `"compact"` arma tarjetas más bajas: dos datos por renglón
   * cuando entran, la primera columna de título y sin los datos vacíos (`null`, `""` o una raya).
   */
  mobileCards?: boolean | "compact" | undefined;
} & KapiTableRowHooks<T>;

/**
 * Lo que se engancha a cada fila: abrirla con un clic (`onRowClick`) y atributos propios por fila
 * (`getRowProps`). Lo comparten `KapiTable` y `KapiDataTable`.
 */
export type KapiTableRowHooks<T> = {
  /**
   * Abre la fila (por ejemplo, su detalle) con un clic o con Enter sobre la fila enfocada: la fila pasa
   * a ser enfocable con Tab y lleva cursor de mano. No se dispara si el clic cae en un control de la
   * fila (checkbox, expansor, ⋯, botones, enlaces, campos) ni si la persona está seleccionando texto.
   * Con `rowSelect`, el clic abre y la selección queda en el checkbox.
   */
  onRowClick?: ((row: T, event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void) | undefined;
  /**
   * Atributos propios de cada fila (el `<tr>`, que en modo `mobileCards` es la tarjeta): `className` se
   * une a las clases de la tabla, `style` se mezcla (el alto de la fila virtual manda), `data-*` pasan
   * tal cual y los handlers corren antes que los de la tabla; con `preventDefault` la tabla no hace lo
   * suyo (por ejemplo, no llama a `onRowClick`). `index` es la posición entre las filas que se ven.
   */
  getRowProps?: ((row: T, index: number) => KapiTableRowAttributes) | undefined;
  /**
   * Tono de cada fila: `neutral` (gris suave, para filas de grupo o subtítulo), `primary` (resaltada),
   * `info`, `success`, `warning` y `danger` pintan el fondo suave del tono; `total` va en negrita con
   * una línea arriba (subtotales y totales dentro del cuerpo).
   * `undefined` deja la fila como siempre. La fila seleccionada conserva el color de selección.
   */
  rowTone?: ((row: T) => KapiTone | "total" | undefined) | undefined;
  /**
   * Dirección del detalle de cada fila. La celda principal (la primera columna visible, o
   * `linkColumn`) lleva un `<a href>` de verdad: Ctrl/Cmd o el botón del medio abren otra pestaña, y
   * un clic en el resto de la fila sigue el enlace (sin `onRowClick`, que manda si está). `undefined`
   * deja la fila sin enlace. La celda no debe traer otro enlace adentro (`render`).
   */
  getRowHref?: ((row: T) => string | undefined) | undefined;
  /** Columna (su `key`) que lleva el enlace de `getRowHref`. Si no está visible, va en la primera. */
  linkColumn?: string | undefined;
  /**
   * Clic izquierdo simple en el enlace de la fila (o en la fila que lo sigue): recibe la dirección y
   * el evento, con `preventDefault` ya hecho, para que un router de SPA navegue. Sin él, el enlace
   * navega como cualquier `<a href>`. Con modificadores o el botón del medio no se llama.
   */
  onRowNavigate?: ((href: string, event: MouseEvent<HTMLElement>) => void) | undefined;
};
