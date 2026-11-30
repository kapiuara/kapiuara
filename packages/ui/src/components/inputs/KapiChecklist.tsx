import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref
} from "react";
import { Check, Search } from "lucide-react";
import { useRangeSelect } from "../../hooks/useRangeSelect";
import { useLabels } from "../locale/KapiLocaleProvider";
import { navKeyOf, nextEnabledIndex } from "../overlays/menuKeyboardLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { KapiInput } from "./KapiInput";
import { useOwnField } from "./ownField";
import { fieldControlProps, resolveReadOnly } from "./fieldLogic";
import {
  checklistBulkState,
  filterChecklistItems,
  orderedChecklistValue,
  setChecklistItems,
  type KapiChecklistItem
} from "./checklistLogic";
import "./KapiChecklist.css";
import { useControllableState } from "../../hooks/useControllableState";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { CHECKLIST_SLOTS as SLOTS } from "./checklistSlots";

export type { KapiChecklistItem } from "./checklistLogic";

/** Textos de `KapiChecklist` (clave `checklist`). */
export type KapiChecklistLabels = {
  /** Nombre accesible del buscador. */
  search: string;
  /** Placeholder del buscador. */
  searchPlaceholder: string;
  /** Botón que marca todos los ítems visibles. */
  selectAll: string;
  /** Botón que desmarca todos los ítems visibles. */
  clearAll: string;
  /** Aviso cuando la búsqueda no encuentra nada. */
  empty: string;
};

export const DEFAULT_CHECKLIST_LABELS: KapiChecklistLabels = {
  search: "Buscar en la lista",
  searchPlaceholder: "Buscar…",
  selectAll: "Marcar todo",
  clearAll: "Desmarcar todo",
  empty: "Sin coincidencias"
};

/** Con más ítems que esto, el buscador aparece solo (si no se fija `searchable`). */
export const CHECKLIST_SEARCH_THRESHOLD = 7;

/**
 * Partes de `KapiChecklist` que acepta `classNames`: `root`, `label`, `search` (el buscador), `bulk`,
 * `bulkButton`,
 * `list`, `option`, `box`, `text`, `name`, `description` y `empty`.
 */
export type KapiChecklistClassNames = KapiClassNames<"checklist">;

/** Atributos nativos (`id`, `style`, `data-*`…) van a la raíz; `aria-label` nombra la lista. */
export type KapiChecklistProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "defaultValue"
> & {
  /** Ref al `<div>` raíz de la lista. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Ítems en el orden en que se ven (los tramos con Shift se arman sobre este orden). */
  items: readonly KapiChecklistItem<Id>[];
  /** Ids marcados. Controlado. */
  value?: readonly NoInfer<Id>[] | undefined;
  /** Ids marcados al montar (no controlado). */
  defaultValue?: readonly NoInfer<Id>[] | undefined;
  /** Recibe los ids marcados, en el orden de `items`. */
  onChange?: ((value: Id[]) => void) | undefined;
  /**
   * Título visible de la lista (rótulo chico en mayúsculas, no el `<label>` de un `KapiField`); también
   * la nombra para lectores de pantalla. Para la etiqueta de formulario, envuélvela en un `KapiField`.
   */
  label?: ReactNode | undefined;
  /** Ayuda / mensaje de error bajo la lista (la envuelve en un `KapiField` sin etiqueta). */
  help?: ReactNode | undefined;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Es lo que entregan las librerías de formularios: un mensaje, no un booleano.
   * Un error que React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid` y `status`.
   */
  error?: ReactNode | undefined;
  /** Clase del `KapiField` propio (con `help`). `className` va a la raíz de la lista. */
  fieldClassName?: string | undefined;
  /**
   * Solo lectura: la lista se enfoca y se recorre, pero no se marca ni desmarca (`aria-readonly`).
   * Sin la prop, la toma del `KapiField`.
   */
  readOnly?: boolean | undefined;
  /** Marca la lista inválida (`aria-invalid` en el listbox). Sin la prop, la toma del `KapiField`. */
  invalid?: boolean | undefined;
  /** Marca la lista obligatoria (`aria-required` en el listbox). Sin la prop, la toma del `KapiField`. */
  required?: boolean | undefined;
  /**
   * Muestra el buscador propio.
   * @default `true` con más de 7 ítems
   */
  searchable?: boolean | undefined;
  /** Texto de búsqueda. Controlado (útil para un buscador compartido entre varias listas). */
  query?: string | undefined;
  /** Texto de búsqueda inicial (no controlado). */
  defaultQuery?: string | undefined;
  /** Se llama al tipear en el buscador propio. */
  onQueryChange?: ((query: string) => void) | undefined;
  /** Muestra "Marcar todo" y "Desmarcar todo" (actúan sobre los ítems visibles). */
  selectAll?: boolean | undefined;
  /** Shift + click y Shift + Espacio marcan el tramo desde el último ítem alternado. Default `true`. */
  rangeSelect?: boolean | undefined;
  /** Desactiva la lista entera. */
  disabled?: boolean | undefined;
  /** Textos fijos (clave `checklist`). */
  labels?: KapiLabelsOverride<KapiChecklistLabels> | undefined;
  /** Clases por parte: `classNames={{ option: "mi-opcion" }}`. Se suman a las propias; `root` se suma a `className`. */
  classNames?: KapiChecklistClassNames | undefined;
};

/**
 * Lista tildable con buscador, selección por tramo y teclado completo (patrón listbox múltiple):
 * flechas/Home/End mueven, Espacio o Enter alternan, Shift + click / Shift + Espacio marcan el tramo
 * desde el último alternado, Shift + flechas extienden la selección y Ctrl/Cmd + A marca o desmarca
 * todo lo visible. Tipear con la lista enfocada escribe en el buscador.
 */
export function KapiChecklist<Id extends string = string>({
  items,
  value,
  defaultValue,
  onChange,
  label,
  help,
  error,
  fieldClassName,
  readOnly: readOnlyProp,
  invalid,
  required,
  searchable,
  query: queryProp,
  defaultQuery,
  onQueryChange,
  selectAll = false,
  rangeSelect = true,
  disabled = false,
  labels,
  className,
  classNames,
  "aria-label": ariaLabel,
  ...rest
}: KapiChecklistProps<Id>) {
  const text = useLabels("checklist", DEFAULT_CHECKLIST_LABELS, labels);
  const own = useOwnField({ help, error, required, invalid, readOnly: readOnlyProp, fieldClassName });
  const field = own.field;
  const readOnly = resolveReadOnly(readOnlyProp, field);
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const listRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const [current, setValue] = useControllableState<readonly Id[], Id[]>(value, defaultValue ?? [], onChange);
  const selected = useMemo(() => new Set<string>(current), [current]);
  const commit = (next: Set<string>) => {
    if (!readOnly) setValue(orderedChecklistValue(items, next));
  };

  const [query, changeQuery] = useControllableState<string>(queryProp, defaultQuery ?? "", onQueryChange);

  const showSearch = searchable ?? items.length > CHECKLIST_SEARCH_THRESHOLD;
  const visible = useMemo(() => filterChecklistItems(items, query), [items, query]);
  const visibleIds = useMemo(() => visible.map((item) => item.id as string), [visible]);
  const enabled = useMemo(
    () => (disabled ? [] : visible.flatMap((item, index) => (item.disabled ? [] : [index]))),
    [visible, disabled]
  );
  const isSelectable = (id: string) => !disabled && items.some((item) => item.id === id && !item.disabled);

  const range = useRangeSelect<string>();
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeIndex = activeId === null ? -1 : visibleIds.indexOf(activeId);
  const optionDomId = (id: string) => `${baseId}-opt-${items.findIndex((item) => item.id === id)}`;

  useEffect(() => {
    if (activeIndex < 0) return;
    listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex]);

  const toggle = (id: string, shift: boolean) => {
    if (!isSelectable(id)) return;
    commit(
      range.toggle({ selected, ids: visibleIds, target: id, shift: rangeSelect && shift, isSelectable })
    );
  };

  const bulk = checklistBulkState(visible, selected);
  const setVisible = (select: boolean) => {
    if (disabled) return;
    commit(setChecklistItems(items, selected, visibleIds, select));
  };

  const onListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const dir = navKeyOf(event.key, "vertical");
    if (dir) {
      event.preventDefault();
      const next = nextEnabledIndex(activeIndex, dir, enabled);
      if (next < 0) return;
      // Con Shift no se da la vuelta: el tramo crecería hasta cubrir toda la lista.
      const wrapped = (dir === "next" && next < activeIndex) || (dir === "prev" && next > activeIndex);
      if (event.shiftKey && rangeSelect && activeIndex >= 0) {
        if (wrapped) return;
        const target = visibleIds[next]!;
        commit(
          range.extend({ selected, ids: visibleIds, target, from: visibleIds[activeIndex]!, isSelectable })
        );
      }
      setActiveId(visibleIds[next]!);
      return;
    }
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (activeId !== null && activeIndex >= 0) toggle(activeId, event.shiftKey);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") {
      event.preventDefault();
      setVisible(bulk !== "all");
      return;
    }
    // Tipear con la lista enfocada busca: el carácter pasa al buscador.
    if (showSearch && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      changeQuery(query + event.key);
      searchRef.current?.focus();
    }
  };

  const focusList = () => {
    if (activeIndex < 0 && enabled.length > 0) setActiveId(visibleIds[enabled[0]!]!);
    listRef.current?.focus();
  };

  const listName = label == null ? { "aria-label": ariaLabel } : { "aria-labelledby": labelId };
  // Sólo el estado de validación del campo: el nombre y el id de la lista siguen siendo propios.
  const validity = fieldControlProps(field, { invalid, required });

  return own.wrap(
    <div
      {...rest}
      {...slot(SLOTS, "root", classNames, disabled && "is-disabled", readOnly && "is-readonly", className)}
    >
      {label != null && (
        <div id={labelId} {...slot(SLOTS, "label", classNames)}>
          {label}
        </div>
      )}
      {showSearch && (
        <KapiInput
          ref={searchRef}
          type="search"
          size="sm"
          {...slot(SLOTS, "search", classNames, "kapi-checklist__search")}
          aria-label={text.search}
          placeholder={text.searchPlaceholder}
          spellCheck={false}
          startIcon={<Search />}
          clearable
          disabled={disabled}
          value={query}
          onChange={(e) => changeQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "Enter") {
              e.preventDefault();
              focusList();
            }
          }}
        />
      )}
      {selectAll && (
        <div {...slot(SLOTS, "bulk", classNames)}>
          <button
            type="button"
            {...slot(SLOTS, "bulkButton", classNames)}
            disabled={disabled || readOnly || bulk === "all"}
            onClick={() => setVisible(true)}
          >
            {text.selectAll}
          </button>
          <button
            type="button"
            {...slot(SLOTS, "bulkButton", classNames)}
            disabled={disabled || readOnly || bulk === "none"}
            onClick={() => setVisible(false)}
          >
            {text.clearAll}
          </button>
        </div>
      )}
      {visible.length > 0 ? (
        <div
          ref={listRef}
          role="listbox"
          aria-multiselectable="true"
          aria-invalid={validity["aria-invalid"]}
          aria-required={validity["aria-required"]}
          aria-describedby={own.wraps ? validity["aria-describedby"] : undefined}
          aria-readonly={readOnly || undefined}
          aria-disabled={disabled || undefined}
          aria-activedescendant={activeIndex >= 0 && activeId !== null ? optionDomId(activeId) : undefined}
          tabIndex={disabled ? -1 : 0}
          {...slot(SLOTS, "list", classNames)}
          onKeyDown={onListKeyDown}
          onFocus={(e) => {
            if (e.target === e.currentTarget && activeIndex < 0 && enabled.length > 0)
              setActiveId(visibleIds[enabled[0]!]!);
          }}
          {...listName}
        >
          {visible.map((item, index) => {
            const on = selected.has(item.id);
            const itemDisabled = disabled || item.disabled === true;
            return (
              <div
                key={item.id}
                id={optionDomId(item.id)}
                data-index={index}
                role="option"
                aria-selected={on}
                aria-disabled={itemDisabled || undefined}
                aria-label={typeof item.label === "string" ? undefined : item.text}
                {...slot(
                  SLOTS,
                  "option",
                  classNames,
                  on && "is-on",
                  index === activeIndex && "is-active",
                  itemDisabled && "is-disabled"
                )}
                onMouseDown={(e) => {
                  // Shift + click no selecciona texto entre clics.
                  if (e.shiftKey) e.preventDefault();
                }}
                onClick={(e) => {
                  if (itemDisabled) return;
                  setActiveId(item.id);
                  toggle(item.id, e.shiftKey);
                }}
              >
                <span {...slot(SLOTS, "box", classNames)} aria-hidden="true">
                  {on && <Check size={12} strokeWidth={3} />}
                </span>
                <span {...slot(SLOTS, "text", classNames)}>
                  <span {...slot(SLOTS, "name", classNames)}>{item.label}</span>
                  {item.description != null && (
                    <span {...slot(SLOTS, "description", classNames)}>{item.description}</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div {...slot(SLOTS, "empty", classNames)} role="status">
          {items.length > 0 ? text.empty : null}
        </div>
      )}
    </div>
  );
}
