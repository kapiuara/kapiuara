/*
 * El «Ordenar por» del modo tarjeta (`mobileCards`), compartido por `KapiTable` y `KapiDataTable`.
 *
 * En tarjeta no hay cabecera de columnas, y antes cada columna ordenable se volvía una píldora arriba
 * de las tarjetas: con ocho columnas, a 390px, eran tres renglones de botones antes del primer dato.
 * Acá es UN select nativo (en el celular abre el selector del sistema) y un botón que invierte la
 * dirección. Lo muestra el CSS sólo cuando la tabla está en tarjetas (la misma container query que
 * arma las tarjetas); en ancho no se ve y ordena la cabecera, como siempre.
 *
 * Es un `<select>` nativo y no `KapiSelect` a propósito: `KapiDataTable` existe para no cargar lo
 * pesado de `KapiTable` (lo fija `KapiDataTable.weight.test.ts`), y `KapiSelect` es de lo pesado.
 */
import { useId } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { KapiSlotAttrs } from "../slotsLogic";
import type { KapiTableLabels } from "./tableLabels";
import { columnText, flipSortDirection, sortFromSelect, type KapiTableSortState } from "./tableLogic";
import type { KapiTableColumn } from "./tableTypes";

/** Partes resueltas por el dueño (`table-*` o `dataTable-*`), igual que `KapiCellSlots`. */
export type TableCardSortSlots = {
  /** La fila del control. */
  root: KapiSlotAttrs;
  /** El texto «Ordenar por». */
  label: KapiSlotAttrs;
  /** El `<select>` con las columnas ordenables. */
  select: KapiSlotAttrs;
  /** El botón que invierte la dirección. */
  direction: KapiSlotAttrs;
};

type Props<T> = {
  columns: ReadonlyArray<KapiTableColumn<T>>;
  sort: KapiTableSortState | null;
  onSortChange: (sort: KapiTableSortState | null) => void;
  text: Pick<KapiTableLabels, "sortBy" | "sortNone" | "sortAsc" | "sortDesc">;
  slots: TableCardSortSlots;
};

/** Sin columnas ordenables no dibuja nada. */
export const TableCardSort = <T,>({ columns, sort, onSortChange, text, slots }: Props<T>) => {
  const id = useId();
  const sortable = columns.filter((c) => c.sortable);
  if (sortable.length === 0) return null;
  const active = sort !== null && sortable.some((c) => c.key === sort.key) ? sort : null;
  const descending = active?.direction === "desc";
  return (
    <div {...slots.root}>
      <label {...slots.label} htmlFor={id}>
        {text.sortBy}
      </label>
      <select
        id={id}
        {...slots.select}
        value={active?.key ?? ""}
        onChange={(e) => onSortChange(sortFromSelect(active, e.currentTarget.value))}
      >
        <option value="">{text.sortNone}</option>
        {sortable.map((c) => (
          <option key={c.key} value={c.key}>
            {columnText(c) ?? c.key}
          </option>
        ))}
      </select>
      <button
        type="button"
        {...slots.direction}
        disabled={active === null}
        aria-label={descending ? text.sortDesc : text.sortAsc}
        title={descending ? text.sortDesc : text.sortAsc}
        onClick={() => onSortChange(flipSortDirection(active))}
      >
        {descending ? (
          <ArrowDown size={16} strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <ArrowUp size={16} strokeWidth={2.2} aria-hidden="true" />
        )}
      </button>
    </div>
  );
};
