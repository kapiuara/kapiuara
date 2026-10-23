import { useId, useRef, useState, type HTMLAttributes, type KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { KapiuaraTag } from "../display/KapiuaraTag";
import { KapiuaraPopover } from "../overlays/KapiuaraPopover";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import { joinClasses } from "../rootProps";
import { KapiuaraDatePicker } from "./KapiuaraDatePicker";
import { KapiuaraDateRangePicker } from "./KapiuaraDateRangePicker";
import {
  facetKeyAction,
  facetMenuItems,
  facetOptionName,
  isDateFacet,
  moveActive,
  toDateRangeValue,
  toDateValue,
  type KapiuaraFacet,
  type KapiuaraFacetChip,
  type KapiuaraFacetMenuItem
} from "./facetedSearchLogic";
import "./KapiuaraFacetedSearch.css";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type KapiuaraFacetedSearchLabels = {
  /** Nombre accesible del campo. */
  input: string;
  placeholder: string;
  /** "Buscar “texto”" en el desplegable. */
  searchFor: string;
  /** Pista al lado de las facetas que piden valor. */
  pickValue: string;
  empty: string;
  /** Prefijo del botón × de cada chip ("Quitar Estado: Pendiente"). */
  remove: string;
  /** Prefijo del nombre accesible del campo de fecha ("Valor de Fecha desde"). */
  valueOf: string;
  /** Botón que quita todos los filtros (con `onClearAll`). */
  clearAll: string;
};

export const DEFAULT_FACETED_SEARCH_LABELS: KapiuaraFacetedSearchLabels = {
  input: "Buscar o filtrar",
  placeholder: "Buscar o filtrar…",
  searchFor: "Buscar",
  pickValue: "elegir valor…",
  empty: "Sin opciones",
  remove: "Quitar",
  valueOf: "Valor de",
  clearAll: "Limpiar todo"
};

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región `role="search"` (el rol es propio). */
export type KapiuaraFacetedSearchProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Facetas que se pueden elegir (lista, fecha o flag), cada una con su `apply`. */
  facets: ReadonlyArray<KapiuaraFacet>;
  /** Filtros activos, como chips removibles (el estado lo tiene la pantalla). */
  chips: ReadonlyArray<KapiuaraFacetChip>;
  /** Texto libre confirmado con Enter. */
  onText: (text: string) => void;
  /**
   * Con esta prop, la barra muestra "Limpiar todo" mientras haya algún chip; al tocarlo se llama una
   * sola vez (la pantalla vacía sus filtros de una, sin quitar chip por chip).
   */
  onClearAll?: (() => void) | undefined;
  /** Textos fijos (clave `facetedSearch`). */
  labels?: KapiuaraLabelsOverride<KapiuaraFacetedSearchLabels> | undefined;
};

/**
 * Búsqueda facetada (patrón Gmail/Jira): un solo campo donde se tipea texto libre (Enter) o se elige
 * una faceta y su valor; cada filtro activo queda como chip removible. Tonta a propósito: recibe las
 * facetas y los chips, y avisa con `onText` y el `apply` de cada faceta; no sabe de tablas ni backends.
 * Teclado: flechas y Enter en el desplegable, Backspace con el campo vacío suelta la faceta pendiente
 * y después el último chip, Escape cancela la faceta pendiente.
 */
export function KapiuaraFacetedSearch({
  facets,
  chips,
  onText,
  onClearAll,
  labels,
  className,
  onMouseDown,
  ...rest
}: KapiuaraFacetedSearchProps) {
  const tx = useLabels("facetedSearch", DEFAULT_FACETED_SEARCH_LABELS, labels);
  const id = useId();
  const listId = `${id}-list`;
  const barRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<KapiuaraFacet | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const items = facetMenuItems(facets, pending, input);
  const dating = isDateFacet(pending);
  const showMenu = open && !dating;

  const focusInput = () => requestAnimationFrame(() => inputRef.current?.focus());
  const reset = () => {
    setInput("");
    setPending(null);
    setActive(-1);
  };
  const finish = () => {
    reset();
    setOpen(false);
    focusInput();
  };

  const select = (item: KapiuaraFacetMenuItem) => {
    if (item.type === "text") {
      onText(item.text);
      finish();
    } else if (item.type === "option") {
      pending?.apply(item.option.value);
      finish();
    } else if (item.facet.kind === "flag") {
      item.facet.apply("true");
      finish();
    } else {
      setPending(item.facet);
      setInput("");
      setActive(-1);
      setOpen(true);
      if (isDateFacet(item.facet)) requestAnimationFrame(() => dateRef.current?.focus());
      else focusInput();
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const action = facetKeyAction(e.key, {
      input,
      pending: !!pending,
      active,
      open: showMenu,
      chips: chips.length
    });
    if (!action) return;
    e.preventDefault();
    switch (action) {
      case "next":
      case "prev":
        setOpen(true);
        setActive((i) => moveActive(showMenu ? i : -1, items.length, action === "next" ? 1 : -1));
        break;
      case "select": {
        const item = items[active];
        if (item) select(item);
        break;
      }
      case "text":
        onText(input.trim());
        finish();
        break;
      case "cancel":
        reset();
        break;
      case "close":
        setOpen(false);
        setActive(-1);
        break;
      case "dropPending":
        setPending(null);
        setActive(-1);
        break;
      case "removeLast":
        chips[chips.length - 1]?.onRemove();
        break;
    }
  };

  /* En el campo de fecha: Escape cancela y Backspace con el campo vacío suelta la faceta. */
  const onDateKeyDown = (e: KeyboardEvent<HTMLSpanElement>) => {
    const empty = (e.target as HTMLInputElement).value === "";
    if (e.key === "Escape" || (e.key === "Backspace" && empty)) {
      e.preventDefault();
      reset();
      focusInput();
    }
  };

  const optionId = (i: number) => `${id}-opt-${i}`;

  return (
    <div
      {...rest}
      ref={barRef}
      className={joinClasses("kapiuara-facets", className)}
      role="search"
      onMouseDown={(e) => {
        onMouseDown?.(e);
        if (e.defaultPrevented) return;
        if (e.target === e.currentTarget) {
          e.preventDefault();
          inputRef.current?.focus();
          setOpen(true);
        }
      }}
    >
      <Search className="kapiuara-facets__icon" size={15} aria-hidden />
      {chips.map((chip) => (
        <KapiuaraTag
          key={chip.key}
          size="sm"
          onRemove={() => {
            chip.onRemove();
            focusInput();
          }}
          removeLabel={`${tx.remove} ${chip.label}`}
        >
          {chip.label}
        </KapiuaraTag>
      ))}
      {pending && (
        <KapiuaraTag size="sm" tone="primary" className="kapiuara-facets__pending">
          {pending.label}:
        </KapiuaraTag>
      )}
      {dating && pending ? (
        <span className="kapiuara-facets__date" onKeyDown={onDateKeyDown}>
          {pending.kind === "dateRange" ? (
            <KapiuaraDateRangePicker
              ref={dateRef}
              aria-label={`${tx.valueOf} ${pending.label}`}
              onChange={({ from, to }) => {
                if (!from || !to) return;
                pending.apply(toDateRangeValue(from, to));
                finish();
              }}
            />
          ) : (
            <KapiuaraDatePicker
              ref={dateRef}
              aria-label={`${tx.valueOf} ${pending.label}`}
              onChange={(d) => {
                if (!d) return;
                pending.apply(toDateValue(d));
                finish();
              }}
            />
          )}
        </span>
      ) : (
        <input
          ref={inputRef}
          className="kapiuara-facets__input"
          type="text"
          role="combobox"
          autoComplete="off"
          aria-label={tx.input}
          aria-expanded={showMenu}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showMenu && active >= 0 ? optionId(active) : undefined}
          placeholder={chips.length === 0 && !pending ? tx.placeholder : undefined}
          value={input}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={(e) => {
            const next = e.relatedTarget as Node | null;
            if (!next || !barRef.current?.contains(next)) setOpen(false);
          }}
          onChange={(e) => {
            setInput(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={onKeyDown}
        />
      )}
      {onClearAll && chips.length > 0 && (
        <button
          type="button"
          className="kapiuara-facets__clear"
          onClick={() => {
            onClearAll();
            reset();
            focusInput();
          }}
        >
          {tx.clearAll}
        </button>
      )}
      <KapiuaraPopover
        open={showMenu}
        anchorRef={barRef}
        onClose={() => setOpen(false)}
        matchAnchorWidth
        role="listbox"
        id={listId}
        aria-label={pending ? pending.label : tx.input}
        closeOnEscape={false}
        restoreFocus={false}
        className="kapiuara-facets__menu"
      >
        {items.length === 0 && <div className="kapiuara-facets__empty">{tx.empty}</div>}
        {items.map((item, i) => (
          <div
            key={
              item.type === "facet"
                ? `f-${item.facet.key}`
                : item.type === "option"
                  ? `o-${item.option.value}`
                  : "t"
            }
            id={optionId(i)}
            role="option"
            aria-selected={i === active}
            aria-label={item.type === "option" ? facetOptionName(item.option) : undefined}
            className={`kapiuara-facets__opt${i === active ? " kapiuara-facets__opt--active" : ""}`}
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(i)}
            onClick={() => select(item)}
          >
            {item.type === "text" ? (
              <span>
                {tx.searchFor} “{item.text}”
              </span>
            ) : item.type === "option" ? (
              <>
                <span>{item.option.label}</span>
                {item.option.count !== undefined && (
                  <span className="kapiuara-facets__count" aria-hidden="true">
                    {item.option.count}
                  </span>
                )}
              </>
            ) : (
              <span>
                <span className="kapiuara-facets__facet">{item.facet.label}</span>
                {item.facet.kind !== "flag" && (
                  <span className="kapiuara-facets__hint"> · {tx.pickValue}</span>
                )}
              </span>
            )}
          </div>
        ))}
      </KapiuaraPopover>
    </div>
  );
}
