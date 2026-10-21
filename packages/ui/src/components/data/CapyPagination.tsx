import { useEffect, type HTMLAttributes } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CapySelect } from "../inputs/CapySelect";
import { useLabels } from "../locale/CapyLocaleProvider";
import { joinClasses } from "../rootProps";
import { computePagination } from "./tableLogic";
import "./CapyTable.css";
import type { CapyLabelsOverride } from "../labelsLogic";

export type CapyPaginationLabels = {
  /** Texto antes del selector de tamaño de página. */
  rowsPerPage: string;
  prevPage: string;
  nextPage: string;
  /** Conector del rango: "1–10 de 42". */
  of: string;
  /** Nombre de la navegación. */
  nav: string;
};

const DEFAULT_LABELS: CapyPaginationLabels = {
  rowsPerPage: "Filas por página",
  prevPage: "Página anterior",
  nextPage: "Página siguiente",
  of: "de",
  nav: "Paginación"
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<nav>`; `aria-label` gana sobre `labels.nav`. */
export type CapyPaginationProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** Página actual, desde 1 (se acota al rango válido). */
  page: number;
  /** Filas por página. */
  pageSize: number;
  /** Total de filas (de todas las páginas); define la cantidad de páginas. */
  total: number;
  /** Se llama con la página nueva (desde 1) al navegar. */
  onPageChange: (page: number) => void;
  /** El selector de tamaño aparece sólo si vienen `pageSizeOptions` y `onPageSizeChange`. */
  pageSizeOptions?: number[];
  /** Se llama con el tamaño elegido en el selector; junto con `pageSizeOptions` lo muestra. */
  onPageSizeChange?: (pageSize: number) => void;
  /** Textos fijos (clave `pagination`). */
  labels?: CapyLabelsOverride<CapyPaginationLabels> | undefined;
};

/**
 * Paginador standalone (rango, anterior/siguiente y tamaño de página). Reusa el footer de la tabla.
 * En los extremos, anterior/siguiente quedan `aria-disabled` (siguen enfocables e ignoran la activación)
 * para que el foco no se pierda al llegar a la primera o la última página.
 */
export function CapyPagination({
  page,
  pageSize,
  total,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  labels,
  className,
  "aria-label": ariaLabel,
  ...rest
}: CapyPaginationProps) {
  const text = useLabels("pagination", DEFAULT_LABELS, labels);
  const info = computePagination({ page, pageSize, total });
  // Si el padre pasó una página fuera de rango, avisarle la página efectiva.
  useEffect(() => {
    if (info.page !== page) onPageChange(info.page);
  }, [info.page, page, onPageChange]);
  return (
    <nav {...rest} className={joinClasses("capy-tablefoot", className)} aria-label={ariaLabel ?? text.nav}>
      <div className="capy-tablefoot__l">
        <span>
          {info.from}–{info.to} {text.of} {total}
        </span>
        {pageSizeOptions && onPageSizeChange && (
          <div className="capy-tablefoot__size">
            <span>{text.rowsPerPage}</span>
            <CapySelect
              size="sm"
              searchable={false}
              aria-label={text.rowsPerPage}
              options={pageSizeOptions.map((n) => ({ value: String(n), label: String(n) }))}
              value={String(pageSize)}
              onChange={(v) => {
                if (v !== null) onPageSizeChange(Number(v));
              }}
            />
          </div>
        )}
      </div>
      <div className="capy-tablefoot__r">
        <button
          type="button"
          className="capy-tablefoot__btn"
          aria-label={text.prevPage}
          aria-disabled={info.canPrev ? undefined : true}
          onClick={() => {
            if (info.canPrev) onPageChange(info.page - 1);
          }}
        >
          <ChevronLeft size={16} strokeWidth={2} />
        </button>
        <span aria-live="polite">
          {info.page} / {info.totalPages}
        </span>
        <button
          type="button"
          className="capy-tablefoot__btn"
          aria-label={text.nextPage}
          aria-disabled={info.canNext ? undefined : true}
          onClick={() => {
            if (info.canNext) onPageChange(info.page + 1);
          }}
        >
          <ChevronRight size={16} strokeWidth={2} />
        </button>
      </div>
    </nav>
  );
}
