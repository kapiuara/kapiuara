/* Menú del encabezado de KapiTable (click derecho o tecla de menú): ordenar, fijar y ocultar esa columna. */
import type { KapiMenuItem } from "../overlays/KapiContextMenu";
import type { KapiTableLabels } from "./tableLabels";
import {
  headerMenuActions,
  type KapiTableColumnPinning,
  type KapiTableHeaderAction,
  type KapiTableSortState,
  type KapiTableStickySide
} from "./tableLogic";

type HeaderMenuContext = {
  sort: KapiTableSortState | null | undefined;
  pinned: Readonly<KapiTableColumnPinning>;
  canPin: boolean;
  canHide: boolean;
  visibleCount: number;
  text: KapiTableLabels;
  onSort: (sort: KapiTableSortState | null) => void;
  onPin: (key: string, side: KapiTableStickySide | null) => void;
  onHide: (key: string) => void;
};

/** Ítems del menú de una columna, en grupos separados (orden, fijado, ocultar). Se arma sólo al abrirlo. */
export const headerMenuItems = (
  column: { key: string; sortable?: boolean | undefined; hideable?: boolean | undefined },
  { text, onSort, onPin, onHide, ...ctx }: HeaderMenuContext
): KapiMenuItem[] => {
  const key = column.key;
  const item = (action: KapiTableHeaderAction): KapiMenuItem => {
    switch (action) {
      case "sort-asc":
        return { label: text.sortAsc, onClick: () => onSort({ key, direction: "asc" }) };
      case "sort-desc":
        return { label: text.sortDesc, onClick: () => onSort({ key, direction: "desc" }) };
      case "sort-clear":
        return { label: text.sortClear, onClick: () => onSort(null) };
      case "pin-left":
        return { label: text.pinColumns, onClick: () => onPin(key, "left") };
      case "pin-right":
        return { label: text.pinColumnsRight, onClick: () => onPin(key, "right") };
      case "unpin":
        return { label: text.unpinColumn, onClick: () => onPin(key, null) };
      case "hide":
        return { label: text.hideColumn, onClick: () => onHide(key) };
    }
  };
  return headerMenuActions(column, ctx).flatMap((g, i) => [
    ...(i > 0 ? [{ sep: true } as const] : []),
    ...g.map(item)
  ]);
};
