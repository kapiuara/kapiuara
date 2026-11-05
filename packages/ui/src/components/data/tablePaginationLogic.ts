import { computePagination, type KapiPaginationInfo } from "./tableLogic";
import type { KapiTableClientPagination, KapiTablePagination } from "./tableTypes";

/** Filas por página del modo cliente cuando no llega `pageSize` ni `defaultPageSize`. */
export const DEFAULT_CLIENT_PAGE_SIZE = 10;

/** `pagination` en modo cliente (la tabla corta la página). Interno. */
export const isClientPagination = (
  pagination: KapiTablePagination | KapiTableClientPagination | undefined
): pagination is KapiTableClientPagination => pagination?.mode === "client";

/**
 * Página que dibuja la tabla en modo cliente: recibe las filas YA filtradas y ordenadas y corta la
 * página pedida, acotada al rango válido (si las filas se achicaron, la última). `info.page` es la
 * página efectiva. Interno: no se exporta del paquete.
 */
export const clientPage = <R>(
  rows: ReadonlyArray<R>,
  page: number,
  pageSize: number
): { rows: R[]; info: KapiPaginationInfo } => {
  const info = computePagination({ page, pageSize, total: rows.length });
  return { rows: info.from === 0 ? [] : rows.slice(info.from - 1, info.to), info };
};
