import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Key,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref
} from "react";
import type { KapiTextWeight } from "../display/textLogic";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import { useKapiLocale, useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses, type KapiRootProps } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { DATA_TABLE_SLOTS } from "./dataTableSlots";
import {
  actColClass,
  ariaSortOf,
  bodyCell,
  cardTitleKey,
  cellClass,
  cellLinkOf,
  columnBoxStyle,
  followRowLink,
  flexShare,
  headerContent,
  rememberRowPointer,
  rowToneClass,
  rowClickFires,
  skeletonBar,
  stateRow,
  stickyInset,
  type StickyLayout
} from "./tableCells";
import { DEFAULT_TABLE_LABELS, type KapiTableLabels } from "./tableLabels";
import {
  computeStickyOffsets,
  computeStickyRightOffsets,
  effectiveColumnWidth,
  firstRightStickyIndex,
  lastStickyIndex,
  nextSortState,
  sortRowsByColumn,
  stickySideOf,
  tableWrapClass,
  type KapiTableColumnWidths,
  type KapiTableSortState
} from "./tableLogic";
import { useRowKeyWarning } from "./useRowKeyWarning";
import { TableFooter } from "./KapiTableFooter";
import { useDelayedBusy } from "../inputs/useDelayedBusy";
import { useFitColumns } from "./useFitColumns";
import { useTableEdges } from "./useTableEdges";
import { useControllableState } from "../../hooks/useControllableState";
import type {
  KapiTableColumn,
  KapiTableFooterRow,
  KapiTableGetRowKey,
  KapiTableKey,
  KapiTableKeyField,
  KapiTableRowHooks
} from "./tableTypes";
import { isRowActivationKey, mergeRowProps, rowLinkKey } from "./rowClickLogic";
import "./KapiTable.css";
import { TableCardSort } from "./tableCardSort";
import { layoutSizeOf } from "../../hooks/layoutSize";

/** Clases por parte de la tabla de datos (ver `slotCatalog.ts`). */
export type KapiDataTableClassNames = KapiClassNames<"dataTable">;

export type KapiDataTableProps<
  T,
  K extends KapiTableKeyField<T> = KapiTableKeyField<T>
> = KapiRootProps<HTMLDivElement> & {
  /** Definición de columnas: las mismas que `KapiTable` (clave, encabezado, render, orden, ancho, fija…). */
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
  /** Elemento raíz (la caja que envuelve la tabla). */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Alto máximo del área con scroll. Se ignora con `fill`. El default (`"58vh"`) hace de la tabla una
   * caja con scroll propio; para una tabla que es la página y scrollea con ella, `maxHeight="none"`.
   * @default "58vh"
   */
  maxHeight?: CSSProperties["maxHeight"] | undefined;
  /** Ocupa el 100% del alto del padre (que debe tener alto definido) y scrollea por dentro. */
  fill?: boolean | undefined;
  /** Envuelve la tabla en una card. */
  card?: boolean | undefined;
  /** `card`: filas blandas y espaciadas, look de listado. Sólo visual. No es la densidad del sistema (`density` de `KapiRoot`/`KapiShell`): se combinan. */
  density?: "default" | "card" | undefined;
  /** Resalta la fila al pasar el mouse. */
  rowHover?: boolean | undefined;
  /**
   * Filas del pie (totales) en un `<tfoot>`, igual que el `footer` de `KapiTable`. Como función recibe
   * las filas en el orden en que se muestran. No se dibuja mientras `loading`.
   */
  footer?:
    | ReadonlyArray<KapiTableFooterRow>
    | ((rows: ReadonlyArray<T>) => ReadonlyArray<KapiTableFooterRow>)
    | undefined;
  /**
   * Las filas a la vista quedaron viejas mientras llegan las nuevas (otra página, otro orden del
   * servidor): se atenúan y la tabla avisa `aria-busy`, sin cambiarlas por el esqueleto de `loading`,
   * que haría saltar el alto. A los 150 ms corre una barra fina en el borde de arriba.
   */
  stale?: boolean | undefined;
  /**
   * Grosor del texto de las celdas del cuerpo. Sin la prop quedan en seminegrita. No cambia la cabecera
   * ni el pie; una columna con `weight` le gana.
   */
  cellWeight?: KapiTextWeight | undefined;
  /**
   * Debajo de 600px de ancho, cada fila se muestra como una tarjeta con "columna: valor". Las columnas
   * ordenables se ordenan con un único «Ordenar por» (select + botón de dirección) arriba de las tarjetas.
   * `"compact"`: dos datos por renglón cuando entran, la primera columna de título y sin los datos vacíos.
   */
  mobileCards?: boolean | "compact" | undefined;
  /** Textos fijos (comparte la clave `table` del locale con `KapiTable`). */
  labels?: KapiLabelsOverride<KapiTableLabels> | undefined;
  /** Orden controlado (`null` = sin orden). Sin esta prop la tabla maneja su propio estado. */
  sort?: KapiTableSortState | null | undefined;
  /** Orden inicial sin control. */
  defaultSort?: KapiTableSortState | null | undefined;
  /** Se llama al cambiar el orden desde el encabezado. */
  onSortChange?: ((sort: KapiTableSortState | null) => void) | undefined;
  /** No reordena localmente (el servidor ya ordenó); el encabezado igual emite `onSortChange`. */
  manualSort?: boolean | undefined;
  /**
   * Reemplaza las filas por un estado de carga. La tabla avisa `aria-busy` y, con filas de esqueleto
   * (que no se leen), anuncia `labels.loading` a los lectores de pantalla.
   */
  loading?: boolean | undefined;
  /**
   * Filas cebra (una sí, una no con fondo). `false`: todas iguales, como `KapiSheet striped={false}`.
   * @default true
   */
  striped?: boolean | undefined;
  /** Filas de esqueleto durante la carga (default 5). Con `0` se muestra el spinner con `loadingMessage`. */
  loadingRows?: number | undefined;
  /** Contenido durante la carga. Default `labels.loading`; `null` no muestra nada. */
  loadingMessage?: ReactNode;
  /** Contenido cuando no hay filas. Default `labels.empty`; `null` no muestra nada. */
  emptyMessage?: ReactNode;
  /** Se llama tras copiar una celda (`copyable`). */
  onCopy?: ((value: unknown) => void) | undefined;
  /** Columna de acciones al final: contenido por fila (botones, enlaces). */
  actions?: ((row: T) => ReactNode) | undefined;
  /** Clases por parte: `classNames={{ cellCopy: "mi-copiar" }}`. Se suman a las propias. */
  classNames?: KapiDataTableClassNames | undefined;
} & KapiTableRowHooks<T>;

const NO_WIDTHS: KapiTableColumnWidths = {};

/**
 * Tabla que sólo muestra datos: encabezado ordenable, columnas fijas, copiar por celda, carga, vacío,
 * acciones por fila y tarjetas en celular. Usa las mismas columnas y estilos que `KapiTable` pero no
 * carga selección, menús, filtro, columnas, paginación, redimensionado, virtualización ni CSV.
 */
export function KapiDataTable<T, K extends KapiTableKeyField<T> = KapiTableKeyField<T>>({
  columns,
  rows,
  keyField = "id" as K,
  getRowKey,
  ref,
  maxHeight,
  fill = false,
  card = false,
  density = "default",
  rowHover = false,
  footer,
  stale = false,
  cellWeight,
  mobileCards = false,
  labels,
  sort,
  defaultSort = null,
  onSortChange,
  manualSort = false,
  loading = false,
  striped = true,
  loadingRows = 5,
  loadingMessage,
  emptyMessage,
  onCopy,
  actions,
  onRowClick,
  getRowProps,
  rowTone,
  getRowHref,
  linkColumn,
  onRowNavigate,
  className,
  classNames,
  style,
  id
}: KapiDataTableProps<T, K>) {
  const text = useLabels("table", DEFAULT_TABLE_LABELS, labels);
  /* La clave de una fila sale de UN solo lugar; `getRowKey` gana sobre `keyField`. */
  /*
   * `getRowKey` se lee por ref para que `claveDe` sea ESTABLE de verdad. Memoizarlo contra la
   * identidad de la prop no alcanza: el consumidor casi siempre escribe una flecha inline
   * (`getRowKey={(r) => r.id}`), que cambia en cada render, y entonces los memos de la selección
   * —que ahora dependen de `claveDe`— recalculaban en cada render, clic de fila incluido, con
   * `presetMatches` costando filas × condiciones. Lo que SÍ cambia la función es que la prop
   * aparezca o desaparezca, y eso es lo que entra en las dependencias.
   *
   * El precio: si el consumidor cambia cómo deriva la clave dejando las mismas filas, los ids
   * siguen hasta el próximo recálculo. Es el lado correcto del canje, porque una clave que cambia
   * para la misma fila ya es un defecto del consumidor: rompe la selección y las keys de React.
   */
  const getRowKeyRef = useRef(getRowKey);
  getRowKeyRef.current = getRowKey;
  const hayGetRowKey = getRowKey !== undefined;
  const claveDe = useCallback(
    (row: T): KapiTableKey => (hayGetRowKey ? getRowKeyRef.current!(row) : (row[keyField] as KapiTableKey)),
    [hayGetRowKey, keyField]
  );

  useRowKeyWarning(
    "KapiDataTable",
    rows,
    claveDe,
    getRowKey ? "getRowKey" : `keyField ("${String(keyField)}")`
  );
  const locale = useKapiLocale();

  const [activeSort, commitSort] = useControllableState<KapiTableSortState | null>(
    sort,
    defaultSort,
    onSortChange
  );
  const changeSort = (key: string) => commitSort(nextSortState(activeSort, key));
  const shownRows = useMemo(
    () => (manualSort ? rows : sortRowsByColumn(rows, columns, activeSort, locale)),
    [manualSort, rows, columns, activeSort, locale]
  );

  const hasActions = Boolean(actions);
  const footerRows = loading ? undefined : typeof footer === "function" ? footer(shownRows) : footer;
  const staleBar = useDelayedBusy(stale);
  const hasRightPins = columns.some((c) => stickySideOf(c.sticky) === "right");
  /* Las fijas a la derecha se apilan después de Acciones, cuyo ancho depende de su contenido. */
  const actHeadRef = useRef<HTMLTableCellElement>(null);
  const [actionsWidth, setActionsWidth] = useState(0);
  useLayoutEffect(() => {
    const th = actHeadRef.current;
    if (!th || !hasRightPins) return undefined;
    const read = () => {
      const w = layoutSizeOf(th).width;
      setActionsWidth((prev) => (prev === w ? prev : w));
    };
    read();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(read);
    ro.observe(th);
    return () => ro.disconnect();
  }, [hasRightPins, hasActions]);

  const layout = useMemo<StickyLayout>(() => {
    const boxes = columns.map((c) => ({ sticky: c.sticky, width: effectiveColumnWidth(c, NO_WIDTHS) }));
    return {
      lefts: computeStickyOffsets(boxes, 0),
      rights: computeStickyRightOffsets(boxes, hasActions ? actionsWidth : 0),
      lastLeft: lastStickyIndex(columns),
      firstRight: firstRightStickyIndex(columns)
    };
  }, [columns, hasActions, actionsWidth]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const { cortaDerecha, cortaIzquierda, medirBordes } = useTableEdges(wrapRef, columns);
  // Con desborde horizontal las celdas de datos parten líneas para entrar: el mismo hook que KapiTable.
  const fitColumns = useFitColumns(wrapRef, true, columns);

  const colSpan = columns.length + (hasActions ? 1 : 0);

  /* Las partes de la celda copiable, resueltas acá: el renderer es compartido con `KapiTable` y el
     `data-slot` lo pone el dueño (ver `KapiCellSlots` en `tableCells.tsx`). */
  const cellSlots = {
    cell: slot(DATA_TABLE_SLOTS, "cell", classNames),
    value: slot(DATA_TABLE_SLOTS, "cellValue", classNames),
    copy: slot(DATA_TABLE_SLOTS, "cellCopy", classNames),
    secondary: slot(DATA_TABLE_SLOTS, "cellSecondary", classNames)
  };
  const emptyContent = emptyMessage === undefined ? text.empty : emptyMessage;
  const loadingContent = loadingMessage === undefined ? text.loading : loadingMessage;

  /* Fila clickeable o con enlace: mismo criterio que KapiTable (ver rowClickLogic). */
  const linkKey = getRowHref ? rowLinkKey(columns, linkColumn) : undefined;
  /** Suma la clase del tono (`rowTone`) a las props propias de la fila. */
  const withRowTone = (own: ReturnType<typeof rowOwnProps>, r: T) => ({
    ...own,
    className: joinClasses(own.className, rowToneClass(rowTone?.(r)))
  });
  const rowOwnProps = (r: T, href: string | undefined) =>
    onRowClick
      ? {
          className: joinClasses("is-clickable", href !== undefined && "is-linked"),
          tabIndex: 0,
          onMouseDown: rememberRowPointer,
          onClick: (e: MouseEvent<HTMLTableRowElement>) => {
            if (rowClickFires(e)) onRowClick(r, e);
          },
          onKeyDown: (e: KeyboardEvent<HTMLTableRowElement>) => {
            const key = { key: e.key, target: e.target, currentTarget: e.currentTarget };
            if (!isRowActivationKey({ ...key, isComposing: e.nativeEvent.isComposing })) return;
            e.preventDefault();
            onRowClick(r, e);
          }
        }
      : href !== undefined
        ? {
            className: "is-linked",
            onMouseDown: rememberRowPointer,
            onClick: (e: MouseEvent<HTMLTableRowElement>) => {
              if (rowClickFires(e)) followRowLink(e);
            }
          }
        : {};

  const skeletonRows = Array.from({ length: loadingRows }, (_, row) => (
    <tr key={`sk-${row}`} className="kapi-table-skrow" aria-hidden>
      {columns.map((c, i) => (
        <td
          key={c.key}
          data-col={c.key}
          className={cellClass(c, i, layout)}
          style={{ ...stickyInset(i, layout), ...columnBoxStyle(c, "td", NO_WIDTHS) }}
        >
          {skeletonBar(c, i, row)}
        </td>
      ))}
      {hasActions && (
        <td className={actColClass(layout)}>
          <KapiSkeleton width={28} height={14} radius={6} style={{ marginInlineStart: "auto" }} />
        </td>
      )}
    </tr>
  ));

  const titleKey = cardTitleKey(columns, mobileCards === "compact");

  return (
    <div
      ref={ref}
      id={id}
      style={style}
      {...slot(
        DATA_TABLE_SLOTS,
        "root",
        classNames,
        joinClasses(
          "kapi-table-shell",
          card && "kapi-table-shell--card",
          fill && "kapi-table-shell--fill",
          mobileCards && "kapi-table-shell--cards",
          mobileCards === "compact" && "kapi-table-shell--cards-compact",
          stale && "kapi-table-shell--stale",
          staleBar && "kapi-table-shell--busy",
          className
        )
      )}
      aria-busy={stale || loading || undefined}
    >
      {/* La región vive siempre (un `role="status"` que aparece junto con su texto no siempre se
          anuncia); el texto sólo con las filas de esqueleto, que son `aria-hidden`. */}
      <span className="kapi-sr-only" role="status">
        {loading && loadingRows > 0 ? text.loading : null}
      </span>
      {mobileCards && (
        <TableCardSort
          columns={columns}
          sort={activeSort}
          onSortChange={commitSort}
          text={text}
          slots={{
            root: slot(DATA_TABLE_SLOTS, "cardSort", classNames),
            label: slot(DATA_TABLE_SLOTS, "cardSortLabel", classNames),
            select: slot(DATA_TABLE_SLOTS, "cardSortSelect", classNames),
            direction: slot(DATA_TABLE_SLOTS, "cardSortDirection", classNames)
          }}
        />
      )}
      {/* Región con scroll: sin tabIndex un teclado no puede recorrerla si las filas no tienen foco. */}
      <div
        ref={wrapRef}
        {...slot(
          DATA_TABLE_SLOTS,
          "scrollArea",
          classNames,
          tableWrapClass({ cortaDerecha, cortaIzquierda, rightEdge: hasActions || hasRightPins })
        )}
        tabIndex={0}
        style={fill || maxHeight === undefined ? undefined : { maxHeight }}
        onScroll={(e) => medirBordes(e.currentTarget)}
      >
        <table
          style={flexShare(columns)}
          {...slot(
            DATA_TABLE_SLOTS,
            "table",
            classNames,
            joinClasses(
              "kapi-table2",
              density === "card" && "kapi-table2--card",
              rowHover && "kapi-table2--hover",
              !striped && "kapi-table2--plain",
              fitColumns && "kapi-table2--fit",
              cellWeight && `kapi-table2--weight-${cellWeight}`
            )
          )}
        >
          <thead>
            <tr>
              {columns.map((c, i) => (
                <th
                  key={c.key}
                  data-col={c.key}
                  className={joinClasses(cellClass(c, i, layout), c.sortable && "is-sortable")}
                  aria-sort={ariaSortOf(c, activeSort)}
                  style={{
                    ...stickyInset(i, layout),
                    ...columnBoxStyle(c, "th", NO_WIDTHS),
                    textAlign: c.align
                  }}
                >
                  {headerContent(c, activeSort, changeSort, text)}
                </th>
              ))}
              {hasActions && (
                <th ref={actHeadRef} className={actColClass(layout)}>
                  {text.actions}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading && (loadingRows > 0 ? skeletonRows : stateRow(colSpan, loadingContent, true))}
            {!loading && shownRows.length === 0 && stateRow(colSpan, emptyContent)}
            {!loading &&
              shownRows.map((r, index) => {
                const href = getRowHref?.(r);
                return (
                  <tr
                    key={claveDe(r) as Key}
                    {...mergeRowProps(getRowProps?.(r, index), withRowTone(rowOwnProps(r, href), r))}
                  >
                    {columns.map((c, i) =>
                      bodyCell(
                        c,
                        i,
                        r,
                        layout,
                        NO_WIDTHS,
                        text,
                        onCopy,
                        cellSlots,
                        undefined,
                        c.key === linkKey ? cellLinkOf(href, onRowNavigate) : undefined,
                        c.key === titleKey
                      )
                    )}
                    {hasActions && (
                      <td className={actColClass(layout)}>
                        <div {...slot(DATA_TABLE_SLOTS, "rowActions", classNames)}>{actions?.(r)}</div>
                      </td>
                    )}
                  </tr>
                );
              })}
          </tbody>
          {!loading && footerRows && footerRows.length > 0 && (
            <TableFooter<T>
              rows={footerRows}
              columns={columns}
              layout={layout}
              widths={NO_WIDTHS}
              selectable={false}
              expandable={false}
              hasActions={hasActions}
            />
          )}
        </table>
      </div>
    </div>
  );
}
