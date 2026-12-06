/*
 * Tabla semántica «cruda»: el marcado de una tabla HTML (`thead`, `tbody`, `tfoot`, `tr`, `th`, `td`) armado a
 * mano, con el aspecto y la densidad de `KapiTable`. Para lo que no tiene modelo de columnas: un informe con
 * celdas combinadas, un cuadro de dos filas, una tabla que viene de Markdown. La tabla con orden, selección,
 * filtro y paginación es `KapiTable`; ésta sólo dibuja.
 *
 * No trae estilos propios: dibuja las MISMAS clases (`kapi-tablewrap`, `kapi-table2`) que `KapiTable`, así que
 * encabezado fijo, cebra, hover, densidad `card`, pie fijo y bordes salen de una sola hoja. `KapiTable.css`
 * es esa hoja; por eso se importa acá y no se escribe una segunda.
 *
 * Y comparte también el AVISO DE CORTE, que es comportamiento y no una hoja: `useTableEdges`, el mismo que
 * usan `KapiTable` y `KapiDataTable`. Las clases solas no alcanzaban: `is-corta-derecha` la calcula el
 * componente, así que una `KapiSheet` que desbordaba se cortaba a cuchillo sin una sola señal de que
 * siguiera a la derecha. Medido en un consumidor con una tabla de Markdown: 888px de caja contra 1149 de
 * contenido, 261 invisibles, y el difuminado nunca aparecía ni al scrollear ni al redimensionar.
 */
import {
  createContext,
  useContext,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type TdHTMLAttributes,
  type ThHTMLAttributes
} from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { joinClasses, type KapiRootProps } from "../rootProps";
import { tableWrapClass } from "./tableLogic";
import { useTableEdges } from "./useTableEdges";
import "../inputs/checkControl.css";
import "../overlays/overlays.css";
import "./KapiTable.css";

/** Alineación del contenido: `start`/`end` siguen la dirección del texto. */
type SheetAlign = "start" | "center" | "end";

/** En qué sección de la tabla está una celda: define el `scope` por defecto de un `<th>`. */
type SheetSection = "head" | "body" | "foot";
const SectionContext = createContext<SheetSection>("body");

/** Estilo de una celda: la alineación lógica y, encima, el `style` de quien la usa. */
const cellStyle = (
  align: SheetAlign | undefined,
  style: CSSProperties | undefined
): CSSProperties | undefined => {
  const textAlign = align;
  return textAlign === undefined ? style : { textAlign, ...style };
};

export type KapiSheetProps = KapiRootProps<HTMLDivElement> &
  Omit<HTMLAttributes<HTMLTableElement>, "className" | "style" | "id" | "children"> & {
    /** Filas de la tabla: `KapiSheetHead`, `KapiSheetBody` y `KapiSheetFoot`. */
    children?: ReactNode;
    /**
     * Nombre de la tabla para lectores de pantalla (`<caption>`). Es sólo para ellos: se recorta con la
     * primitiva `.kapi-sr-only` en vez de ocultarse, así sigue en el árbol de accesibilidad. El título
     * visible, si lo hay, va fuera de la tabla.
     */
    caption?: ReactNode;
    /**
     * Alto máximo del área con scroll. Con él, el encabezado (`KapiSheetHead`) y el pie
     * (`KapiSheetFoot`) quedan fijos arriba y abajo mientras las filas scrollean. Sin él la tabla
     * crece con su contenido y no hay nada que fijar.
     */
    maxHeight?: CSSProperties["maxHeight"];
    /** `card`: filas blandas y espaciadas, look de listado. Sólo visual. No es la densidad del sistema (`density` de `KapiRoot`/`KapiShell`): se combinan. */
    density?: "default" | "card" | undefined;
    /**
     * Cebra: las filas pares con fondo suave, como en `KapiTable`. Con `false` todas llevan el fondo de
     * la tarjeta, que es lo que corresponde en un informe con celdas combinadas (`rowSpan`), donde la
     * cebra deja de coincidir con lo que se lee como una fila.
     * @default true
     */
    striped?: boolean | undefined;
    /** Resalta la fila al pasar el mouse (fondo tenue). Opt-in: apagado por defecto. */
    rowHover?: boolean | undefined;
    /**
     * La tabla es de MAQUETACIÓN, no de datos: le saca el `role` de tabla (`presentation`) para que un
     * lector de pantalla no anuncie «tabla, 2 filas» ni intente relacionar celdas con encabezados.
     * Una tabla de datos —la que tiene encabezados que describen sus columnas o filas— NO lleva esto.
     */
    layout?: boolean | undefined;
  };

/**
 * Tabla semántica de marcado propio: `<KapiSheet>` envuelve a `KapiSheetHead`, `KapiSheetBody` y
 * `KapiSheetFoot`, y éstos a `KapiSheetRow`, `KapiSheetHeaderCell` y `KapiSheetCell`. Dibuja `<table>`,
 * `<thead>`, `<tr>`, `<th>` y `<td>` reales con `colSpan` y `rowSpan` nativos.
 *
 * `className`, `style`, `id` y `ref` van al contenedor con scroll (la superficie visible); `aria-*`,
 * `data-*` y el resto de atributos, a la `<table>`.
 *
 * No ordena, no selecciona, no filtra, no pagina ni virtualiza: para eso, `KapiTable` (con `footer` y
 * `colSpan` por columna si el informe sí tiene columnas).
 */
export const KapiSheet = ({
  children,
  caption,
  maxHeight,
  density = "default",
  striped = true,
  rowHover = false,
  layout = false,
  className,
  style,
  id,
  ref,
  ...rest
}: KapiSheetProps) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const refs = useMergedRefs<HTMLDivElement>(wrapRef, ref);
  /* `children` como dependencia: acá no hay modelo de columnas que mirar, y lo que cambia el desborde es
     el contenido. El observador del hook cubre el resto (montaje y cambio de tamaño de la caja). */
  const { cortaDerecha, cortaIzquierda, medirBordes } = useTableEdges(wrapRef, children);
  return (
    <div
      ref={refs}
      id={id}
      className={joinClasses(
        /* `rightEdge: false`: una Sheet no tiene columna de acciones ni fijas a la derecha, que son los dos
         casos en que `KapiTable` apaga el difuminado porque ya hay otra sombra en ese borde. */
        tableWrapClass({ cortaDerecha, cortaIzquierda, rightEdge: false }),
        className
      )}
      style={maxHeight === undefined ? style : { maxHeight, ...style }}
      // El área con scroll tiene que poder recorrerse con el teclado aunque las celdas no tengan nada enfocable.
      tabIndex={0}
      onScroll={(e) => medirBordes(e.currentTarget)}
    >
      <table
        {...rest}
        {...(layout && { role: "presentation" })}
        className={joinClasses(
          "kapi-table2",
          density === "card" && "kapi-table2--card",
          !striped && "kapi-table2--plain",
          rowHover && "kapi-table2--hover"
        )}
      >
        {caption !== undefined && caption !== null && <caption className="kapi-sr-only">{caption}</caption>}
        {children}
      </table>
    </div>
  );
};

export type KapiSheetHeadProps = HTMLAttributes<HTMLTableSectionElement> & {
  /** Ref a la `<thead>`. */
  ref?: Ref<HTMLTableSectionElement> | undefined;
};

/** Encabezado de la tabla (`<thead>`): queda fijo arriba cuando `KapiSheet` tiene `maxHeight`. */
export const KapiSheetHead = ({ ref, ...rest }: KapiSheetHeadProps) => (
  <SectionContext.Provider value="head">
    <thead ref={ref} {...rest} />
  </SectionContext.Provider>
);

export type KapiSheetBodyProps = HTMLAttributes<HTMLTableSectionElement> & {
  /** Ref a la `<tbody>`. */
  ref?: Ref<HTMLTableSectionElement> | undefined;
};

/** Cuerpo de la tabla (`<tbody>`). */
export const KapiSheetBody = ({ ref, ...rest }: KapiSheetBodyProps) => (
  <SectionContext.Provider value="body">
    <tbody ref={ref} {...rest} />
  </SectionContext.Provider>
);

export type KapiSheetFootProps = HTMLAttributes<HTMLTableSectionElement> & {
  /** Ref a la `<tfoot>`. */
  ref?: Ref<HTMLTableSectionElement> | undefined;
};

/** Pie de la tabla (`<tfoot>`, totales): queda fijo abajo cuando `KapiSheet` tiene `maxHeight`. */
export const KapiSheetFoot = ({ ref, ...rest }: KapiSheetFootProps) => (
  <SectionContext.Provider value="foot">
    <tfoot ref={ref} {...rest} />
  </SectionContext.Provider>
);

export type KapiSheetRowProps = HTMLAttributes<HTMLTableRowElement> & {
  /** Ref a la `<tr>`. */
  ref?: Ref<HTMLTableRowElement> | undefined;
  /** Marca la fila como seleccionada o resaltada (el mismo fondo que una fila seleccionada de `KapiTable`). */
  selected?: boolean | undefined;
};

/** Fila de la tabla (`<tr>`). */
export const KapiSheetRow = ({ selected = false, className, ref, ...rest }: KapiSheetRowProps) => (
  <tr ref={ref} {...rest} className={joinClasses(selected && "is-selected", className)} />
);

export type KapiSheetCellProps = Omit<TdHTMLAttributes<HTMLTableCellElement>, "align"> & {
  /** Ref a la `<td>`. */
  ref?: Ref<HTMLTableCellElement> | undefined;
  /** Alineación del contenido. Sin ella, la de la tabla (al inicio). */
  align?: SheetAlign | undefined;
  /**
   * Deja que el texto parta en varias líneas. Por defecto una celda no parte (como en `KapiTable`), que
   * es lo que se quiere para cifras y códigos y no para una descripción.
   */
  wrap?: boolean | undefined;
  /**
   * La columna se ajusta a su contenido y no recibe ancho sobrante (`width: 1%`, sin partir líneas): las
   * acciones de una fila o un código corto. Va en la celda de encabezado y en las de datos de la columna.
   */
  shrink?: boolean | undefined;
};

/** Celda de datos (`<td>`). `colSpan` y `rowSpan` son los nativos. */
export const KapiSheetCell = ({
  align,
  wrap = false,
  shrink = false,
  className,
  style,
  ref,
  ...rest
}: KapiSheetCellProps) => (
  <td
    ref={ref}
    {...rest}
    className={joinClasses(wrap && "is-flex", shrink && "is-shrink", className)}
    style={cellStyle(align, style)}
  />
);

export type KapiSheetHeaderCellProps = Omit<ThHTMLAttributes<HTMLTableCellElement>, "align"> & {
  /** Ref a la `<th>`. */
  ref?: Ref<HTMLTableCellElement> | undefined;
  /** Alineación del contenido. Sin ella, la de la tabla (al inicio). */
  align?: SheetAlign | undefined;
  /** Deja que el texto parta en varias líneas (por defecto no parte). */
  wrap?: boolean | undefined;
  /** La columna se ajusta a su contenido y no recibe ancho sobrante (ver `KapiSheetCell`). */
  shrink?: boolean | undefined;
  /**
   * A qué describe el encabezado. Por defecto sale de DONDE está: `col` dentro de `KapiSheetHead`,
   * `row` en el cuerpo o el pie (la etiqueta de una fila, «Total activo»). Se puede pisar con
   * `colgroup` o `rowgroup` para un encabezado que agrupa varias columnas o filas.
   */
  scope?: ThHTMLAttributes<HTMLTableCellElement>["scope"];
};

/** Celda de encabezado (`<th>`) de una columna o de una fila. */
export const KapiSheetHeaderCell = ({
  align,
  wrap = false,
  shrink = false,
  scope,
  className,
  style,
  ref,
  ...rest
}: KapiSheetHeaderCellProps) => {
  const section = useContext(SectionContext);
  return (
    <th
      ref={ref}
      {...rest}
      scope={scope ?? (section === "head" ? "col" : "row")}
      className={joinClasses(wrap && "is-flex", shrink && "is-shrink", className)}
      style={cellStyle(align, style)}
    />
  );
};
