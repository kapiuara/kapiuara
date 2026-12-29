import { useEffect, type HTMLAttributes, type Ref } from "react";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useLabels } from "../locale/KapiLocaleProvider";
import { computePagination } from "./tableLogic";
import { KapiPaginationFooter } from "./KapiPaginationFooter";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";

/** Clases por parte del pie de paginación (ver `slotCatalog.ts`). */
export type KapiPaginationClassNames = KapiClassNames<"pagination">;

export type KapiPaginationLabels = {
  /** Texto antes del selector de tamaño de página. */
  rowsPerPage: string;
  /** Botón de ir a la primera página. */
  firstPage: string;
  prevPage: string;
  nextPage: string;
  /** Botón de ir a la última página. */
  lastPage: string;
  /** Conector del rango: "1–10 de 42". */
  of: string;
  /** Prefijo del nombre accesible de cada número en `variant="numbered"`: "Página 7". */
  page: string;
  /** Nombre de la navegación. */
  nav: string;
};

const DEFAULT_LABELS: KapiPaginationLabels = {
  rowsPerPage: "Filas por página",
  firstPage: "Primera página",
  prevPage: "Página anterior",
  nextPage: "Página siguiente",
  lastPage: "Última página",
  of: "de",
  page: "Página",
  nav: "Paginación"
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<nav>`; `aria-label` gana sobre `labels.nav`. */
export type KapiPaginationProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** Ref al `<nav>` raíz. */
  ref?: Ref<HTMLElement> | undefined;
  /** Página actual, desde 1 (se acota al rango válido). */
  page: number;
  /** Filas por página. */
  pageSize: number;
  /** Total de filas (de todas las páginas); define la cantidad de páginas. */
  total: number;
  /**
   * Se está pidiendo la página: con el `total` todavía en 0, el rango queda en gris en vez de decir «0–0 de 0».
   * @default false
   */
  loading?: boolean | undefined;
  /** Se llama con la página nueva (desde 1) al navegar. */
  onPageChange: (page: number) => void;
  /** El selector de tamaño aparece sólo si vienen `pageSizeOptions` y `onPageSizeChange`. */
  pageSizeOptions?: readonly number[] | undefined;
  /** Se llama con el tamaño elegido en el selector; junto con `pageSizeOptions` lo muestra. */
  onPageSizeChange?: ((pageSize: number) => void) | undefined;
  /**
   * Muestra los botones de primera y última página, a los lados de anterior y siguiente. Se apagan con
   * `showEdges={false}` (p. ej. cuando hay pocas páginas y no aportan).
   * @default true
   */
  showEdges?: boolean | undefined;
  /**
   * Resumen "1–10 de 42" a la izquierda. Se apaga cuando la pantalla ya dice cuántos resultados
   * hay y repetirlo sobra.
   * @default true
   */
  showRange?: boolean | undefined;
  /**
   * `range` escribe "3 / 20" entre las flechas; `numbered` dibuja la tira de números con saltos
   * (`1 2 3 … 20`), que es la forma habitual cuando la persona salta a una página concreta.
   * @default "range"
   */
  variant?: "range" | "numbered" | undefined;
  /**
   * Páginas a cada lado de la actual en `numbered`. Con 0, la tira se reduce a los extremos y la
   * actual, que es lo que entra en un teléfono. Sin la prop lo decide la librería: 1, y 0 en una
   * pantalla angosta (≤767px), así la tira no salta de línea sin un `useMediaQuery` en la app.
   * @default 1 (0 en una pantalla angosta)
   */
  siblings?: number | undefined;
  /**
   * Páginas fijas en cada extremo en `numbered`.
   * @default 1
   */
  boundaries?: number | undefined;
  /** Textos fijos (clave `pagination`). */
  labels?: KapiLabelsOverride<KapiPaginationLabels> | undefined;
  /** Clases por parte: `classNames={{ button: "mi-boton" }}`. Se suman a las propias. */
  classNames?: KapiPaginationClassNames | undefined;
};

/**
 * Paginador standalone (rango o tira numerada, primera/anterior/siguiente/última y tamaño de página).
 * Comparte el pie con la tabla.
 * En los extremos, los botones que no pueden avanzar quedan `aria-disabled` (siguen enfocables e ignoran la activación)
 * para que el foco no se pierda al llegar a la primera o la última página.
 */
export function KapiPagination({
  page,
  pageSize,
  total,
  loading = false,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  showEdges = true,
  showRange = true,
  variant = "range",
  siblings: siblingsAsked,
  boundaries = 1,
  labels,
  classNames,
  className,
  "aria-label": ariaLabel,
  ...rest
}: KapiPaginationProps) {
  const text = useLabels("pagination", DEFAULT_LABELS, labels);
  const angosta = useMediaQuery("(max-width: 767px)");
  const siblings = siblingsAsked ?? (angosta ? 0 : 1);
  const info = computePagination({ page, pageSize, total });
  // Si el padre pasó una página fuera de rango, avisarle la página efectiva. Con `total` en 0 no hay
  // rango contra el que corregir: suele ser un pedido en curso, y avisar la página 1 la perdería.
  useEffect(() => {
    if (total > 0 && info.page !== page) onPageChange(info.page);
  }, [total, info.page, page, onPageChange]);
  return (
    <KapiPaginationFooter
      aria-busy={loading || undefined}
      {...rest}
      as="nav"
      loading={loading}
      className={className}
      aria-label={ariaLabel ?? text.nav}
      info={info}
      pageSize={pageSize}
      total={total}
      onPageChange={onPageChange}
      pageSizeOptions={pageSizeOptions}
      onPageSizeChange={onPageSizeChange}
      showEdges={showEdges}
      showRange={showRange}
      variant={variant}
      siblings={siblings}
      boundaries={boundaries}
      labels={text}
      classNames={classNames}
    />
  );
}
