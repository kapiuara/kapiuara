/*
 * El «Ordenar por» del modo tarjeta (`mobileCards`), compartido por `KapiTable` y `KapiDataTable`.
 *
 * En tarjeta no hay cabecera de columnas, y antes cada columna ordenable se volvía una píldora arriba
 * de las tarjetas: con ocho columnas, a 390px, eran tres renglones de botones antes del primer dato.
 * Acá es UN select nativo (en el celular abre el selector del sistema) y un botón que invierte la
 * dirección. Lo muestra el CSS sólo cuando la tabla está en tarjetas (la misma container query que
 * arma las tarjetas); en ancho no se ve y ordena la cabecera, como siempre.
 *
 * Sin orden es un control compacto al final del renglón: el ícono y «Ordenar», con el `<select>`
 * transparente encima (el toque lo abre igual). Un «Ordenar por: Sin orden» a lo ancho arriba de cada
 * lista era ruido. Con orden vuelve la forma completa: la columna elegida y la dirección. El nombre
 * accesible es siempre «Ordenar por» (`aria-label`), aunque el rótulo visible diga «Ordenar».
 *
 * Es un `<select>` nativo y no `KapiSelect` a propósito: `KapiDataTable` existe para no cargar lo
 * pesado de `KapiTable` (lo fija `KapiDataTable.weight.test.ts`), y `KapiSelect` es de lo pesado.
 */
import { useId } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { joinClasses } from "../rootProps";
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
  text: Pick<KapiTableLabels, "sortBy" | "sortNone" | "sortIdle" | "sortAsc" | "sortDesc">;
  slots: TableCardSortSlots;
};

/** Sin columnas ordenables no dibuja nada. */
export const TableCardSort = <T,>({ columns, sort, onSortChange, text, slots }: Props<T>) => {
  const id = useId();
  const sortable = columns.filter((c) => c.sortable);
  if (sortable.length === 0) return null;
  const active = sort !== null && sortable.some((c) => c.key === sort.key) ? sort : null;
  const descending = active?.direction === "desc";
  const idle = active === null;
  const root = idle ? { ...slots.root, className: joinClasses(slots.root.className, "is-idle") } : slots.root;
  return (
    <div {...root}>
      <label {...slots.label} htmlFor={id}>
        {idle ? (
          <>
            <ArrowUpDown size={16} strokeWidth={2.2} aria-hidden="true" />
            {text.sortIdle}
          </>
        ) : (
          text.sortBy
        )}
      </label>
      <select
        id={id}
        {...slots.select}
        aria-label={text.sortBy}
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
      {!idle && (
        <button
          type="button"
          {...slots.direction}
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
      )}
    </div>
  );
};
