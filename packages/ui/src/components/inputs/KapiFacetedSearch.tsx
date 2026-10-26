import { useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent } from "react";
import { createLoadSequencer } from "./asyncSelectLogic";
import { Search } from "lucide-react";
import { KapiTag } from "../display/KapiTag";
import { KapiPopover } from "../overlays/KapiPopover";
import { useLabels } from "../locale/KapiLocaleProvider";
import { joinClasses } from "../rootProps";
import { KapiDatePicker } from "./KapiDatePicker";
import { KapiDateRangePicker } from "./KapiDateRangePicker";
import {
  facetChipText,
  facetKeyAction,
  facetMenuItems,
  facetOptionName,
  isDateFacet,
  moveActive,
  toDateRangeValue,
  toDateValue,
  type KapiFacet,
  type KapiFacetChip,
  type KapiFacetMenuItem,
  type KapiFacetOption
} from "./facetedSearchLogic";
import "./KapiFacetedSearch.css";
import type { KapiLabelsOverride } from "../labelsLogic";

export type KapiFacetedSearchLabels = {
  /** Nombre accesible del campo. */
  input: string;
  /** Nombre accesible de la región `role="search"`. Dos búsquedas en la misma página son
   *  indistinguibles sin él; `aria-label` del consumidor lo pisa. */
  region: string;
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
  /** Mientras `loadOptions` de la faceta está resolviendo. */
  loading: string;
  /** Cuando `loadOptions` falla: el menú lo dice en vez de quedar vacío, que parece "sin datos". */
  loadError: string;
};

export const DEFAULT_FACETED_SEARCH_LABELS: KapiFacetedSearchLabels = {
  input: "Buscar o filtrar",
  region: "Búsqueda",
  placeholder: "Buscar o filtrar…",
  searchFor: "Buscar",
  pickValue: "elegir valor…",
  empty: "Sin opciones",
  remove: "Quitar",
  valueOf: "Valor de",
  clearAll: "Limpiar todo",
  loading: "Buscando…",
  loadError: "No se pudieron cargar los valores"
};

/** Lo último que devolvió `loadOptions`, atado a la faceta y al texto que lo pidieron. */
type AsyncFacetResult = {
  key: string;
  query: string;
  options: ReadonlyArray<KapiFacetOption>;
  error: boolean;
};

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región `role="search"` (el rol es propio). */
export type KapiFacetedSearchProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Facetas que se pueden elegir (lista, fecha o flag), cada una con su `apply`. */
  facets: ReadonlyArray<KapiFacet>;
  /** Filtros activos, como chips removibles (el estado lo tiene la pantalla). */
  chips: ReadonlyArray<KapiFacetChip>;
  /** Texto libre confirmado con Enter. */
  onText: (text: string) => void;
  /** Espera tras la última tecla antes de llamar a `loadOptions` de la faceta, en ms. @default 300 */
  loadDelay?: number;
  /**
   * Cambiar este valor tira el resultado cacheado y vuelve a pedir. Es la única forma de refrescar
   * lo que cargó `loadOptions`, porque ese estado vive adentro del componente y el consumidor no
   * lo puede alcanzar. Los datos que el consumidor YA tiene (filas, opciones estáticas) se
   * refrescan pasando props nuevas: para eso no hace falta esto.
   */
  reloadKey?: unknown;
  /**
   * Con esta prop, la barra muestra "Limpiar todo" mientras haya algún chip; al tocarlo se llama una
   * sola vez (la pantalla vacía sus filtros de una, sin quitar chip por chip).
   */
  onClearAll?: (() => void) | undefined;
  /** Textos fijos (clave `facetedSearch`). */
  labels?: KapiLabelsOverride<KapiFacetedSearchLabels> | undefined;
};

/**
 * Búsqueda facetada (patrón Gmail/Jira): un solo campo donde se tipea texto libre (Enter) o se elige
 * una faceta y su valor; cada filtro activo queda como chip removible. Tonta a propósito: recibe las
 * facetas y los chips, y avisa con `onText` y el `apply` de cada faceta; no sabe de tablas ni backends.
 * Teclado: flechas y Enter en el desplegable, Backspace con el campo vacío suelta la faceta pendiente
 * y después el último chip, Escape cancela la faceta pendiente.
 */
export function KapiFacetedSearch({
  facets,
  chips,
  onText,
  onClearAll,
  loadDelay = 300,
  reloadKey,
  labels,
  className,
  onMouseDown,
  "aria-label": ariaLabel,
  ...rest
}: KapiFacetedSearchProps) {
  const tx = useLabels("facetedSearch", DEFAULT_FACETED_SEARCH_LABELS, labels);
  const id = useId();
  const listId = `${id}-list`;
  const barRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<KapiFacet | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loaded, setLoaded] = useState<AsyncFacetResult | null>(null);
  const [sequencer] = useState(createLoadSequencer);
  /* Un `reloadKey` nuevo invalida lo cargado y el efecto de carga vuelve a pedir. */
  const lastReload = useRef(reloadKey);
  useEffect(() => {
    if (Object.is(lastReload.current, reloadKey)) return;
    lastReload.current = reloadKey;
    sequencer.cancel();
    setLoaded(null);
  }, [reloadKey, sequencer]);

  const query = input.trim();
  const needsLoad = typeof pending?.loadOptions === "function";
  // El resultado sirve sólo si es de ESTA faceta y de ESTE texto; si no, hay que pedir de nuevo.
  const fresh = needsLoad && loaded?.key === pending?.key && loaded?.query === query ? loaded : null;
  const loading = needsLoad && !fresh;

  const items = facetMenuItems(facets, pending, input, fresh && !fresh.error ? fresh.options : undefined);

  // Lo último que se pidió, leído dentro del timer sin re-armarlo en cada tecla.
  const dating = isDateFacet(pending);
  const showMenu = open && !dating;

  const loadRef = useRef(pending?.loadOptions);
  useEffect(() => {
    loadRef.current = pending?.loadOptions;
  });

  /* Carga con debounce: sólo el último pedido escribe, los anteriores se abortan al empezar otro.
     Mismo camino que `KapiSelect`, que ya tiene el guardia de respuestas fuera de orden. */
  useEffect(() => {
    if (!needsLoad || !showMenu || fresh) return;
    const facetKey = pending?.key ?? "";
    const timer = setTimeout(() => {
      const load = loadRef.current;
      if (!load) return;
      const request = sequencer.start();
      let result: Promise<ReadonlyArray<KapiFacetOption>>;
      try {
        result = load(query, { signal: request.signal });
      } catch (error) {
        // Un throw sincrónico se trata como rechazo: si no, escaparía del timer.
        result = Promise.reject(error);
      }
      result.then(
        (options) => {
          if (!request.isCurrent()) return;
          setLoaded({ key: facetKey, query, options, error: false });
          setActive(-1);
        },
        () => {
          if (request.isCurrent()) setLoaded({ key: facetKey, query, options: [], error: true });
        }
      );
    }, loadDelay);
    return () => clearTimeout(timer);
  }, [needsLoad, showMenu, fresh, query, loadDelay, pending?.key, sequencer]);

  /* Al cerrar, al cambiar de faceta y al desmontar se aborta lo que esté en vuelo. El error se
     olvida para que volver a abrir reintente en vez de quedar pegado. */
  useEffect(() => {
    if (!showMenu || !pending) {
      sequencer.cancel();
      setLoaded((prev) => (prev?.error ? null : prev));
    }
    return () => sequencer.cancel();
  }, [showMenu, pending, sequencer]);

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

  const select = (item: KapiFacetMenuItem) => {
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
      className={joinClasses("kapi-facets", className)}
      role="search"
      aria-label={ariaLabel ?? tx.region}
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
      <Search className="kapi-facets__icon" size={15} aria-hidden />
      {chips.map((chip) => (
        <KapiTag
          key={chip.key}
          size="sm"
          onRemove={() => {
            chip.onRemove();
            focusInput();
          }}
          removeLabel={`${tx.remove} ${facetChipText(chip)}`}
        >
          {facetChipText(chip)}
        </KapiTag>
      ))}
      {pending && (
        <KapiTag size="sm" tone="primary" className="kapi-facets__pending">
          {pending.label}:
        </KapiTag>
      )}
      {dating && pending ? (
        <span className="kapi-facets__date" onKeyDown={onDateKeyDown}>
          {pending.kind === "dateRange" ? (
            <KapiDateRangePicker
              ref={dateRef}
              aria-label={`${tx.valueOf} ${pending.label}`}
              onChange={({ from, to }) => {
                if (!from || !to) return;
                pending.apply(toDateRangeValue(from, to));
                finish();
              }}
            />
          ) : (
            <KapiDatePicker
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
          className="kapi-facets__input"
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
          className="kapi-facets__clear"
          onClick={() => {
            onClearAll();
            reset();
            focusInput();
          }}
        >
          {tx.clearAll}
        </button>
      )}
      <KapiPopover
        open={showMenu}
        anchorRef={barRef}
        onClose={() => setOpen(false)}
        matchAnchorWidth
        role="listbox"
        id={listId}
        aria-label={pending ? pending.label : tx.input}
        closeOnEscape={false}
        restoreFocus={false}
        className="kapi-facets__menu"
      >
        {loading && <div className="kapi-facets__empty">{tx.loading}</div>}
        {!loading && fresh?.error && (
          <div className="kapi-facets__empty kapi-facets__empty--err">{tx.loadError}</div>
        )}
        {!loading && !fresh?.error && items.length === 0 && (
          <div className="kapi-facets__empty">{tx.empty}</div>
        )}
        {!loading &&
          !fresh?.error &&
          items.map((item, i) => (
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
              className={`kapi-facets__opt${i === active ? " kapi-facets__opt--active" : ""}`}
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
                    <span className="kapi-facets__count" aria-hidden="true">
                      {item.option.count}
                    </span>
                  )}
                </>
              ) : (
                <span>
                  <span className="kapi-facets__facet">{item.facet.label}</span>
                  {item.facet.kind !== "flag" && <span className="kapi-facets__hint"> · {tx.pickValue}</span>}
                </span>
              )}
            </div>
          ))}
      </KapiPopover>
    </div>
  );
}
