import type { HTMLAttributes } from "react";
import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from "lucide-react";
import { KapiSelect } from "../inputs/KapiSelect";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { PAGINATION_SLOTS } from "./paginationSlots";
import { pageItems } from "./paginationPagesLogic";
import type { KapiPaginationInfo } from "./tableLogic";
import { KapiSkeleton } from "../feedback/KapiSkeleton";
import "./KapiTable.css";

/** Textos que dibuja el pie; `KapiPaginationLabels` y las labels de la tabla los traen todos. */
export type KapiPaginationFooterLabels = {
  rowsPerPage: string;
  firstPage: string;
  prevPage: string;
  nextPage: string;
  lastPage: string;
  of: string;
  /** Prefijo del nombre accesible de cada número: "Página 7". */
  page: string;
};

type Props = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** `nav` en el paginador standalone (es un landmark con nombre); `div` dentro de la tabla, que ya es su propia región. */
  as: "nav" | "div";
  info: KapiPaginationInfo;
  pageSize: number;
  total: number;
  /** Cargando: mientras el total siga en 0 no se escribe «0–0 de 0», que parece un resultado vacío. */
  loading?: boolean | undefined;
  onPageChange: (page: number) => void;
  pageSizeOptions?: readonly number[] | undefined;
  onPageSizeChange?: ((pageSize: number) => void) | undefined;
  /** Botones de primera y última página. */
  showEdges: boolean;
  /** Resumen "1–10 de 42" a la izquierda. @default true */
  showRange?: boolean | undefined;
  /** `range` dibuja "3 / 20"; `numbered`, la tira de números. @default "range" */
  variant?: "range" | "numbered" | undefined;
  /** Vecinos a cada lado de la actual (sólo `numbered`). @default 1 */
  siblings?: number | undefined;
  /** Páginas fijas en cada extremo (sólo `numbered`). @default 1 */
  boundaries?: number | undefined;
  labels: KapiPaginationFooterLabels;
  /** Clases por parte; sólo las pasa `KapiPagination` (ver `paginationSlots.ts`). */
  classNames?: KapiClassNames<"pagination"> | undefined;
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
  loading = false,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  showEdges,
  showRange = true,
  variant = "range",
  siblings = 1,
  boundaries = 1,
  labels,
  className,
  classNames,
  ...rest
}: Props) {
  const unknown = loading && total === 0;
  return (
    /* `{...rest}` va DESPUÉS de la raíz para que, embutido en un `KapiTable`, gane el `data-slot`
       del contenedor (`table-pagination`): la excepción deliberada que documenta la cabecera de
       `slotCatalog.ts`. `slot()` sólo trae `className` y `data-slot`, así que no pisa nada más. */
    <Root {...slot(PAGINATION_SLOTS, "root", classNames, className)} {...rest}>
      <div {...slot(PAGINATION_SLOTS, "left", classNames)}>
        {showRange && (
          <span>
            {unknown ? (
              <KapiSkeleton inline width={84} height={12} radius={6} />
            ) : (
              <>
                {info.from}–{info.to} {labels.of} {total}
              </>
            )}
          </span>
        )}
        {pageSizeOptions && onPageSizeChange && (
          <div {...slot(PAGINATION_SLOTS, "pageSize", classNames)}>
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
      <div {...slot(PAGINATION_SLOTS, "right", classNames)}>
        {showEdges && (
          <button
            type="button"
            {...slot(PAGINATION_SLOTS, "button", classNames)}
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
          {...slot(PAGINATION_SLOTS, "button", classNames)}
          aria-label={labels.prevPage}
          aria-disabled={info.canPrev ? undefined : true}
          onClick={() => {
            if (info.canPrev) onPageChange(info.page - 1);
          }}
        >
          <ChevronLeft className="kapi-flip-rtl" size={16} strokeWidth={2} />
        </button>
        {variant === "range" ? (
          <span {...slot(PAGINATION_SLOTS, "page", classNames)} aria-live="polite">
            {unknown ? (
              <KapiSkeleton inline width={32} height={12} radius={6} />
            ) : (
              <>
                {info.page} / {info.totalPages}
              </>
            )}
          </span>
        ) : (
          <span {...slot(PAGINATION_SLOTS, "pages", classNames)}>
            {pageItems({
              page: info.page,
              totalPages: info.totalPages,
              siblings,
              boundaries
            }).map((item, i) =>
              item === "gap" ? (
                /* El salto es decoración: `aria-hidden` para que no se lea "…" entre números. */
                <span key={`gap-${i}`} {...slot(PAGINATION_SLOTS, "gap", classNames)} aria-hidden="true">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  {...slot(PAGINATION_SLOTS, "button", classNames)}
                  aria-label={`${labels.page} ${item}`}
                  aria-current={item === info.page ? "page" : undefined}
                  onClick={() => {
                    if (item !== info.page) onPageChange(item);
                  }}
                >
                  {item}
                </button>
              )
            )}
          </span>
        )}
        <button
          type="button"
          {...slot(PAGINATION_SLOTS, "button", classNames)}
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
            {...slot(PAGINATION_SLOTS, "button", classNames)}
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
