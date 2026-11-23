/* Selección de KapiTable: estado controlado o interno, tramos con Shift, condiciones con nombre del
   checkbox de la cabecera y el aviso para extender la selección al dataset completo. */
import { useMemo } from "react";
import { Loader2 } from "lucide-react";
import { useControllableState } from "../../hooks/useControllableState";
import { formatCount } from "../../hooks/numberFormatLogic";
import { useRangeSelect } from "../../hooks/useRangeSelect";
import type { KapiMenuItem } from "../overlays/KapiContextMenu";
import {
  datasetActionLabel,
  datasetHintLabel,
  datasetNoticeState,
  datasetSelectedLabel,
  type DatasetNoticeLabels
} from "./datasetSelectionLogic";
import { selectOnlyWithin, selectionState } from "./tableLogic";
import type {
  KapiTableClassNames,
  KapiTableDataset,
  KapiTableKeyField,
  KapiTableSelectionPreset
} from "./tableTypes";
import { slot } from "../slotsLogic";
import { TABLE_SLOTS } from "./tableSlots";

/** Lista vacía estable para el default de la selección. */
const NO_IDS: ReadonlyArray<never> = [];

type TableSelectionInput<T, K extends KapiTableKeyField<T>> = {
  /** Filas que la tabla muestra (ya filtradas y ordenadas). */
  rows: ReadonlyArray<T>;
  /** Cómo sale la clave de una fila: `getRowKey` del consumidor, o la propiedad `keyField`. */
  claveDe: (row: T) => unknown;
  selectable: boolean;
  selectedIds: ReadonlyArray<T[K]> | undefined;
  defaultSelectedIds: ReadonlyArray<T[K]> | undefined;
  onSelectedIdsChange: ((ids: Array<T[K]>) => void) | undefined;
  isRowSelectable: ((row: T) => boolean) | undefined;
  selectionPresets: ReadonlyArray<KapiTableSelectionPreset<T>> | undefined;
  rangeSelect: boolean;
  dataset: KapiTableDataset | undefined;
  /** Texto para lectores mientras una condición resuelve (`labels.loading`). */
  loadingLabel: string;
  locale: string | undefined;
};

export const useTableSelection = <T, K extends KapiTableKeyField<T>>({
  rows,
  claveDe,
  selectable,
  selectedIds,
  defaultSelectedIds,
  onSelectedIdsChange,
  isRowSelectable,
  selectionPresets,
  rangeSelect,
  dataset,
  loadingLabel,
  locale
}: TableSelectionInput<T, K>) => {
  type Id = T[K];
  /* ---- selección: controlada si llega `selectedIds`, interna si no ---- */
  const [selectedArray, setSelectedArray] = useControllableState<ReadonlyArray<Id>>(
    selectedIds,
    defaultSelectedIds ?? NO_IDS,
    onSelectedIdsChange && ((ids) => onSelectedIdsChange([...ids]))
  );
  const sel = useMemo<ReadonlySet<Id>>(() => new Set(selectedArray), [selectedArray]);
  const commitSelection = (next: Set<Id>) => setSelectedArray([...next]);

  const clearSelection = () => commitSelection(new Set());
  const selectedList = [...sel];

  /* Ancla del rango: última fila alternada sin Shift. */
  const rowRange = useRangeSelect<Id>();
  const hasPresets = selectable && selectionPresets !== undefined && selectionPresets.length > 0;
  /* ids seleccionables: "seleccionar todo" sólo afecta a estas filas */
  const selectableRows = useMemo(
    () => rows.filter((r) => (isRowSelectable ? isRowSelectable(r) : true)),
    [rows, isRowSelectable]
  );
  // Por `claveDe`, no por `keyField`: con `getRowKey` la selección tiene que usar las MISMAS claves
  // que las filas, o selecciona ids que no existen. Va en las dependencias de verdad, y la tabla lo
  // entrega estable a través de un ref justamente para que listarlo acá no recalcule en cada render
  // cuando el consumidor pasa una flecha inline, que es lo que pasa casi siempre.
  const allIds = useMemo(() => selectableRows.map((r) => claveDe(r) as T[K]), [selectableRows, claveDe]);
  /* Ids que cumple cada condición, memoizados aparte de los ítems del menú: el barrido de filas no
     depende de la selección, y acá dentro se recalcularía en cada clic de fila (filas × condiciones). */
  const presetMatches = useMemo(
    () =>
      hasPresets && selectionPresets
        ? selectionPresets.map((preset) => ({
            preset,
            /* Sólo las condiciones locales barren filas; en una remota el número y el clic son del consumidor. */
            matching:
              preset.match !== undefined
                ? selectableRows.filter(preset.match).map((r) => claveDe(r) as T[K])
                : []
          }))
        : [],
    [hasPresets, selectionPresets, selectableRows, claveDe]
  );
  /* `pending` se ve en el slot `icon` del ítem (un Loader2 con `kapi-table-spin`, el mismo giro de la
     tabla, ya exento del gate de movimiento) en vez de sumar una prop al menú; el texto sólo para
     lectores sale de `labels.loading`. El ítem queda `disabled`: eso lo anuncia `aria-disabled`. */
  const presetItems: KapiMenuItem[] = presetMatches.map(({ preset, matching }) => {
    const count = preset.onSelect !== undefined ? preset.count : matching.length;
    const pending = preset.pending === true;
    const icon = pending ? (
      <>
        <Loader2 size={14} strokeWidth={2.2} className="kapi-table-spin" aria-hidden />
        <span className="kapi-sr-only">{loadingLabel}</span>
      </>
    ) : (
      preset.icon
    );
    return {
      /* Pendiente va SIN contador: el único momento en que `pending` se puede ver es con el menú
         abierto y el número todavía en camino, así que mostrar un `(N)` ahí sería mostrar un número
         que no es. Clickear un ítem cierra el menú, así que el estado «resolviendo tras el clic» no
         se ve nunca: medido, el ítem ya no está en el DOM. */
      label: pending ? preset.label : `${preset.label} (${formatCount(count, locale)})`,
      ...(icon !== undefined && { icon }),
      disabled: pending || count === 0,
      onClick: preset.onSelect ?? (() => commitSelection(selectOnlyWithin(sel, allIds, matching)))
    };
  });
  const headerState = selectionState(allIds, sel);
  const datasetNotice =
    dataset !== undefined && selectable
      ? datasetNoticeState({
          headerState,
          shown: allIds.length,
          total: dataset.total,
          selected: dataset.selected === true
        })
      : "none";

  /** Alterna una fila; con Shift y un ancla válida aplica el mismo estado a todo el tramo. */
  const activateRow = (id: Id, shift: boolean) => {
    commitSelection(rowRange.toggle({ selected: sel, ids: allIds, target: id, shift: rangeSelect && shift }));
  };

  return {
    sel,
    commitSelection,
    clearSelection,
    selectedList,
    allIds,
    hasPresets,
    presetItems,
    headerState,
    datasetNotice,
    activateRow
  };
};

/**
 * Aviso para extender la selección al dataset completo (modelo Gmail) o deshacerlo.
 *
 * La región viva se monta junto con la tabla y no con el aviso, y es a propósito: un lector de pantalla
 * sólo anuncia lo que CAMBIA dentro de una región que ya existía, así que una `role="status"` que aparece
 * al mismo tiempo que su texto se queda muda. Vacía no tiene clase ni contenido, así que no ocupa nada.
 * Es el mismo patrón del contador del filtro y de `KapiBulkBar`.
 */
export function TableDatasetNotice({
  dataset,
  notice,
  shown,
  clearLabel,
  labels,
  locale,
  classNames
}: {
  /** `classNames` de la tabla: acá cuenta `datasetNotice`. */
  classNames?: KapiTableClassNames | undefined;
  dataset: KapiTableDataset;
  notice: ReturnType<typeof datasetNoticeState>;
  /** Filas seleccionables que la tabla tiene. */
  shown: number;
  clearLabel: string;
  /** Textos del aviso (provider/`labels` de la tabla); las funciones de `dataset` les ganan. */
  labels: DatasetNoticeLabels;
  /** Locale de los números. */
  locale: string;
}) {
  const attrs = slot(TABLE_SLOTS, "datasetNotice", classNames);
  return (
    // Vacía no tiene clase (ni la del consumidor): sólo el `data-slot`, así sigue sin ocupar nada.
    <div {...attrs} className={notice === "none" ? undefined : attrs.className} role="status">
      {notice === "offer" && (
        <>
          <span>
            {dataset.hintLabel
              ? dataset.hintLabel(shown, dataset.total)
              : datasetHintLabel(shown, dataset.total, labels, locale)}
          </span>
          <button type="button" className="kapi-link" onClick={dataset.onSelect}>
            {dataset.actionLabel
              ? dataset.actionLabel(dataset.total)
              : datasetActionLabel(dataset.total, labels, locale)}
          </button>
        </>
      )}
      {notice === "selected" && (
        <>
          <span>
            {dataset.selectedLabel
              ? dataset.selectedLabel(dataset.total)
              : datasetSelectedLabel(dataset.total, labels, locale)}
          </span>
          {dataset.onClear && (
            <button type="button" className="kapi-link" onClick={dataset.onClear}>
              {clearLabel}
            </button>
          )}
        </>
      )}
    </div>
  );
}
