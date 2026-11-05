import { useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent, type Ref } from "react";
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
  facetOperators,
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
  type KapiFacetOperator,
  type KapiFacetOption
} from "./facetedSearchLogic";
import "./KapiFacetedSearch.css";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";

export type KapiFacetedSearchLabels = {
  /** Nombre accesible del campo. */
  input: string;
  /** Nombre accesible de la región `role="search"`. Dos búsquedas en la misma página son
   *  indistinguibles sin él; `aria-label` del consumidor lo pisa. */
  region: string;
  placeholder: string;
  /** "Buscar “texto”" en el desplegable. */
  searchFor: string;
  /** Pista al lado de las facetas que piden elegir un valor. */
  pickValue: string;
  /** Pista al lado de las facetas de texto (`kind: "text"`), que piden escribirlo. */
  typeValue: string;
  empty: string;
  /** Prefijo del botón × de cada chip ("Quitar Estado: Pendiente"). */
  remove: string;
  /**
   * Prefijo del nombre accesible del campo de fecha ("Valor de Fecha desde").
   * Se llamaba `valueOf`, y ese nombre rompía la prop entera: `Object.prototype` le presta un
   * `valueOf` a todo objeto literal, así que TypeScript lo veía en el tipo aparente de cualquier
   * override parcial, comparaba `() => Object` contra `string` y rechazaba `labels` completo
   * (TS2322 nombrando una clave que el consumidor nunca escribió). Ninguna clave de labels puede
   * llamarse como un miembro de `Object.prototype`; lo fija `components/labels.types.test.tsx`.
   */
  valuePrefix: string;
  /** Botón que quita todos los filtros (con `onClearAll`). */
  clearAll: string;
  /** Mientras `loadOptions` de la faceta está resolviendo. */
  loading: string;
  /** Cuando `loadOptions` falla: el menú lo dice en vez de quedar vacío, que parece "sin datos". */
  loadError: string;
  /** Nombre accesible del desplegable mientras se elige la comparación ("Estado: Cómo comparar"). */
  pickOperator: string;
  /** Comparación `eq`. */
  operatorEq: string;
  /** Comparación `ne`. */
  operatorNe: string;
  /** Comparación `contains`. */
  operatorContains: string;
  /** Comparación `startsWith`. */
  operatorStartsWith: string;
  /** Comparación `endsWith`. */
  operatorEndsWith: string;
  /** Comparación `gt`. */
  operatorGt: string;
  /** Comparación `gte`. */
  operatorGte: string;
  /** Comparación `lt`. */
  operatorLt: string;
  /** Comparación `lte`. */
  operatorLte: string;
};

export const DEFAULT_FACETED_SEARCH_LABELS: KapiFacetedSearchLabels = {
  input: "Buscar o filtrar",
  region: "Búsqueda",
  placeholder: "Buscar o filtrar…",
  searchFor: "Buscar",
  pickValue: "elegir valor…",
  typeValue: "escribir texto…",
  empty: "Sin opciones",
  remove: "Quitar",
  valuePrefix: "Valor de",
  clearAll: "Limpiar todo",
  loading: "Buscando…",
  loadError: "No se pudieron cargar los valores",
  pickOperator: "Cómo comparar",
  operatorEq: "es",
  operatorNe: "no es",
  operatorContains: "contiene",
  operatorStartsWith: "empieza con",
  operatorEndsWith: "termina con",
  operatorGt: "mayor que",
  operatorGte: "mayor o igual que",
  operatorLt: "menor que",
  operatorLte: "menor o igual que"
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
  /** Ref al `<div>` raíz del buscador. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Facetas que se pueden elegir (lista, texto, fecha o flag), cada una con su `apply`. */
  facets: ReadonlyArray<KapiFacet>;
  /** Filtros activos, como chips removibles (el estado lo tiene la pantalla). */
  chips: ReadonlyArray<KapiFacetChip>;
  /** Texto libre confirmado con Enter, sin campo elegido. Con una faceta `text` pendiente va a su `apply`. */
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
 * Una faceta `text` es búsqueda libre sobre un campo elegido: el texto va a su `apply`, no a `onText`.
 * Si la faceta declara `operators` (dos o más), antes del valor se elige cómo comparar.
 * Teclado: flechas y Enter en el desplegable, Backspace con el campo vacío suelta el operador elegido,
 * después la faceta pendiente y después el último chip, Escape cancela la faceta pendiente.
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
  ref,
  ...rest
}: KapiFacetedSearchProps) {
  const tx = useLabels("facetedSearch", DEFAULT_FACETED_SEARCH_LABELS, labels);
  const id = useId();
  const listId = `${id}-list`;
  const barRef = useRef<HTMLDivElement>(null);
  const barRefs = useMergedRefs(barRef, ref);
  const inputRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState<KapiFacet | null>(null);
  /* Comparación elegida para la faceta pendiente; `null` mientras falta elegirla. */
  const [operator, setOperator] = useState<KapiFacetOperator | null>(null);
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
  const awaitingOperator = !!pending && facetOperators(pending).length >= 2 && operator === null;
  /* Una faceta de texto no tiene opciones que cargar, aunque declare `loadOptions`. */
  const textFacet = pending?.kind === "text" && !awaitingOperator;
  const needsLoad =
    typeof pending?.loadOptions === "function" && pending.kind !== "text" && !awaitingOperator;
  const operatorText: Record<KapiFacetOperator, string> = {
    eq: tx.operatorEq,
    ne: tx.operatorNe,
    contains: tx.operatorContains,
    startsWith: tx.operatorStartsWith,
    endsWith: tx.operatorEndsWith,
    gt: tx.operatorGt,
    gte: tx.operatorGte,
    lt: tx.operatorLt,
    lte: tx.operatorLte
  };
  const chipText = (chip: KapiFacetChip) =>
    facetChipText(chip, chip.operator ? operatorText[chip.operator] : undefined);
  // El resultado sirve sólo si es de ESTA faceta y de ESTE texto; si no, hay que pedir de nuevo.
  const fresh = needsLoad && loaded?.key === pending?.key && loaded?.query === query ? loaded : null;
  const loading = needsLoad && !fresh;

  const items = facetMenuItems(
    facets,
    pending,
    input,
    fresh && !fresh.error ? fresh.options : undefined,
    operator
  );

  // Lo último que se pidió, leído dentro del timer sin re-armarlo en cada tecla.
  const dating = isDateFacet(pending) && !awaitingOperator;
  /* Con una faceta de texto y el campo vacío no hay nada que ofrecer: el menú queda cerrado. */
  const showMenu = open && !dating && !(textFacet && items.length === 0);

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
    setOperator(null);
    setActive(-1);
  };
  const finish = () => {
    reset();
    setOpen(false);
    focusInput();
  };

  /* Con la faceta y la comparación resueltas: un flag aplica ya; el resto pide su valor. */
  const chooseOperator = (facet: KapiFacet, chosen: KapiFacetOperator) => {
    if (facet.kind === "flag") {
      facet.apply("true", chosen);
      finish();
      return;
    }
    setPending(facet);
    setOperator(chosen);
    setInput("");
    setActive(-1);
    setOpen(true);
    if (isDateFacet(facet)) requestAnimationFrame(() => dateRef.current?.focus());
    else focusInput();
  };

  /* Backspace con el campo vacío: suelta primero la comparación y recién después la faceta. */
  const dropLast = () => {
    if (operator !== null && pending && facetOperators(pending).length >= 2) setOperator(null);
    else {
      setPending(null);
      setOperator(null);
    }
    setActive(-1);
    focusInput();
  };

  /* Con una faceta de texto pendiente el texto es su valor; si no, es la búsqueda libre. */
  const applyText = (text: string) => {
    if (pending?.kind === "text") pending.apply(text, operator ?? "eq");
    else onText(text);
    finish();
  };

  const select = (item: KapiFacetMenuItem) => {
    if (item.type === "text") {
      applyText(item.text);
    } else if (item.type === "option") {
      pending?.apply(item.option.value, operator ?? "eq");
      finish();
    } else if (item.type === "operator") {
      chooseOperator(item.facet, item.operator);
    } else {
      const operators = facetOperators(item.facet);
      if (operators.length >= 2) {
        // Falta elegir cómo comparar: el valor (o el calendario) viene después.
        setPending(item.facet);
        setOperator(null);
        setInput("");
        setActive(-1);
        setOpen(true);
        focusInput();
      } else {
        chooseOperator(item.facet, operators[0] ?? "eq");
      }
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const action = facetKeyAction(e.key, {
      input,
      pending: !!pending,
      pendingText: textFacet,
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
        applyText(input.trim());
        break;
      case "cancel":
        reset();
        break;
      case "close":
        setOpen(false);
        setActive(-1);
        break;
      case "dropPending":
        dropLast();
        break;
      case "removeLast":
        chips[chips.length - 1]?.onRemove();
        break;
    }
  };

  /* En el campo de fecha: Escape cancela y Backspace con el campo vacío suelta la faceta. */
  const onDateKeyDown = (e: KeyboardEvent<HTMLSpanElement>) => {
    const empty = (e.target as HTMLInputElement).value === "";
    if (e.key === "Escape") {
      e.preventDefault();
      reset();
      focusInput();
    } else if (e.key === "Backspace" && empty) {
      e.preventDefault();
      dropLast();
    }
  };

  const optionId = (i: number) => `${id}-opt-${i}`;

  return (
    <div
      {...rest}
      ref={barRefs}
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
          removeLabel={`${tx.remove} ${chipText(chip)}`}
        >
          {chipText(chip)}
        </KapiTag>
      ))}
      {pending && (
        <KapiTag size="sm" tone="primary" className="kapi-facets__pending">
          {pending.label}
          {operator && operator !== "eq" ? ` ${operatorText[operator]}` : ""}:
        </KapiTag>
      )}
      {dating && pending ? (
        <span className="kapi-facets__date" onKeyDown={onDateKeyDown}>
          {pending.kind === "dateRange" ? (
            <KapiDateRangePicker
              ref={dateRef}
              aria-label={`${tx.valuePrefix} ${pending.label}`}
              onChange={({ from, to }) => {
                if (!from || !to) return;
                pending.apply(toDateRangeValue(from, to), operator ?? "eq");
                finish();
              }}
            />
          ) : (
            <KapiDatePicker
              ref={dateRef}
              aria-label={`${tx.valuePrefix} ${pending.label}`}
              onChange={(d) => {
                if (!d) return;
                pending.apply(toDateValue(d), operator ?? "eq");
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
          /* A pending text facet shows no menu while the field is empty, so the placeholder is the
             only affordance left: it stands in for the option list a `list` facet would show. */
          placeholder={textFacet ? tx.typeValue : chips.length === 0 && !pending ? tx.placeholder : undefined}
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
        aria-label={
          pending ? (awaitingOperator ? `${pending.label}: ${tx.pickOperator}` : pending.label) : tx.input
        }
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
                    : item.type === "operator"
                      ? `op-${item.operator}`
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
              ) : item.type === "operator" ? (
                <span>{operatorText[item.operator]}</span>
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
                  {item.facet.kind !== "flag" && (
                    <span className="kapi-facets__hint">
                      {" "}
                      · {item.facet.kind === "text" ? tx.typeValue : tx.pickValue}
                    </span>
                  )}
                </span>
              )}
            </div>
          ))}
      </KapiPopover>
    </div>
  );
}
