import type { HTMLAttributes } from "react";
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from "lucide-react";
import { KapiSelect } from "../inputs/KapiSelect";
import { mergeClasses } from "../slotsLogic";
import type { KapiPaginationInfo } from "./tableLogic";
import "./KapiTable.css";

/** Textos que dibuja el pie; `KapiPaginationLabels` y las labels de la tabla los traen todos. */
export type KapiPaginationFooterLabels = {
  rowsPerPage: string;
  firstPage: string;
  prevPage: string;
  nextPage: string;
  lastPage: string;
  of: string;
};

type Props = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** `nav` en el paginador standalone (es un landmark con nombre); `div` dentro de la tabla, que ya es su propia región. */
  as: "nav" | "div";
  info: KapiPaginationInfo;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  pageSizeOptions?: readonly number[] | undefined;
  onPageSizeChange?: ((pageSize: number) => void) | undefined;
  /** Botones de primera y última página. */
  showEdges: boolean;
  labels: KapiPaginationFooterLabels;
};

/**
 * Pie de paginación compartido por `KapiPagination` y `KapiTable`. Vivía duplicado en los dos y las copias
 * ya habían divergido (sólo una anunciaba el cambio de página), así que cada botón nuevo habría que haberlo
 * puesto dos veces. Interno: no se exporta desde el barril.
 *
 * En los extremos los botones quedan `aria-disabled` (enfocables, ignoran la activación) para que el foco no
 * se pierda al llegar a la primera o a la última página.
 */
export function KapiPaginationFooter({
  as: Root,
  info,
  pageSize,
  total,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  showEdges,
  labels,
  className,
  ...rest
}: Props) {
  return (
    <Root {...rest} className={mergeClasses("kapi-tablefoot", className)}>
      <div className="kapi-tablefoot__l">
        <span>
          {info.from}–{info.to} {labels.of} {total}
        </span>
        {pageSizeOptions && onPageSizeChange && (
          <div className="kapi-tablefoot__size">
            <span>{labels.rowsPerPage}</span>
            <KapiSelect
              size="sm"
              searchable={false}
              aria-label={labels.rowsPerPage}
              options={pageSizeOptions.map((n) => ({ value: String(n), label: String(n) }))}
              value={String(pageSize)}
              onChange={(v) => {
                if (v !== null) onPageSizeChange(Number(v));
              }}
            />
          </div>
        )}
      </div>
      <div className="kapi-tablefoot__r">
        {showEdges && (
          <button
            type="button"
            className="kapi-tablefoot__btn"
            aria-label={labels.firstPage}
            aria-disabled={info.canPrev ? undefined : true}
            onClick={() => {
              if (info.canPrev) onPageChange(1);
            }}
          >
            <ChevronFirst size={16} strokeWidth={2} />
          </button>
        )}
        <button
          type="button"
          className="kapi-tablefoot__btn"
          aria-label={labels.prevPage}
          aria-disabled={info.canPrev ? undefined : true}
          onClick={() => {
            if (info.canPrev) onPageChange(info.page - 1);
          }}
        >
          <ChevronLeft className="kapi-flip-rtl" size={16} strokeWidth={2} />
        </button>
        <span className="kapi-tablefoot__page" aria-live="polite">
          {info.page} / {info.totalPages}
        </span>
        <button
          type="button"
          className="kapi-tablefoot__btn"
          aria-label={labels.nextPage}
          aria-disabled={info.canNext ? undefined : true}
          onClick={() => {
            if (info.canNext) onPageChange(info.page + 1);
          }}
        >
          <ChevronRight className="kapi-flip-rtl" size={16} strokeWidth={2} />
        </button>
        {showEdges && (
          <button
            type="button"
            className="kapi-tablefoot__btn"
            aria-label={labels.lastPage}
            aria-disabled={info.canNext ? undefined : true}
            onClick={() => {
              if (info.canNext) onPageChange(info.totalPages);
            }}
          >
            <ChevronLast size={16} strokeWidth={2} />
          </button>
        )}
      </div>
    </Root>
  );
}
