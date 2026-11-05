import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref
} from "react";
import { createPortal } from "react-dom";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { KapiField, useKapiField } from "./KapiField";
import { assignRef, fieldControlProps, joinIds, resolveValidation } from "./fieldLogic";
import { inputClasses, type KapiInputSize } from "./KapiInput";
import type { KapiFieldStatus } from "./KapiField";
import {
  clampActiveIndex,
  createRequestTracker,
  defaultGetLabel,
  filterOptions,
  highlightParts,
  AUTOCOMPLETE_MENU_PLACEMENT,
  moveActiveIndex,
  shouldOpen
} from "./autocompleteLogic";
import "./KapiAutocomplete.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import { usePlacement } from "../../hooks/usePlacement";
import { useControllableState } from "../../hooks/useControllableState";
import type { KapiLabelsOverride } from "../labelsLogic";

export type KapiAutocompleteRenderContext = {
  /** Current input text (for custom highlighting). */
  query: string;
  /** Whether this option is the keyboard/hover active one. */
  active: boolean;
};

type KapiAutocompleteBaseProps<T> = {
  /** Input text; with it the field is controlled. */
  value?: string | undefined;
  /** Valor inicial sin controlar (sin `value`): el campo guarda el texto tipeado. @default "" */
  defaultValue?: string | undefined;
  /** Called with the new text on every keystroke, and with the option label on select (see `fillOnSelect`). */
  onChange?: ((text: string) => void) | undefined;
  /** Called when a suggestion is chosen (Enter or click). */
  onSelect?: (option: T) => void;
  /** Text of an option. Defaults to the string itself or its `label` property. */
  getLabel?: (option: T) => string;
  /** Stable React key of an option. Defaults to its label. */
  getKey?: (option: T) => string | number;
  /** Custom option content. Defaults to the label with the matched fragment highlighted. */
  renderOption?: (option: T, context: KapiAutocompleteRenderContext) => ReactNode;
  /** Write the chosen option label into the input via `onChange` on select. Default `true`. */
  fillOnSelect?: boolean;
  /** Minimum trimmed characters before the dropdown opens (and async loads fire). Default `0`. */
  minChars?: number;
  /** Max suggestions shown. Default `8`. */
  maxResults?: number;
  /** Debounce for `loadOptions`, in ms. Default `250`. */
  debounceMs?: number;
  /** Empty state copy. Wins over `labels.noResults` ("Sin resultados"). */
  noResultsText?: string;
  /** Loading state copy. Wins over `labels.loading` ("Buscando…"). */
  loadingText?: string;
  /** Fixed copy (key `autocomplete`). */
  labels?: KapiLabelsOverride<KapiAutocompleteLabels> | undefined;
  /** Tamaño del campo: `sm` · `md` · `lg`. */
  size?: KapiInputSize;
  /** Marca el campo inválido: borde rojo, `aria-invalid` y la ayuda en color de error. Gana sobre `status`. */
  invalid?: boolean | undefined;
  /** Validación no erróneo (`ok`, `pending`): borde y ayuda. El valor `err` está deprecado: usa `invalid`. */
  status?: KapiFieldStatus;
  /** Etiqueta visible; con ella (o `help`) el input se envuelve en un `KapiField`. */
  label?: ReactNode;
  /** Marca el campo obligatorio (`required` en el input y en el `KapiField`). */
  required?: boolean;
  /** Texto de ayuda o error bajo el campo. */
  help?: ReactNode;
  /** Class of the `KapiField` wrapper (if `label`/`help`). `className` goes to the input. */
  fieldClassName?: string;
  /** Clase del `<input>` (la del envoltorio va en `fieldClassName`). */
  className?: string;
  /** Ref al `<input>` (React 19 pasa `ref` como prop). */
  ref?: Ref<HTMLInputElement>;
};

/** Synchronous suggestions: filtered locally by label. */
type KapiAutocompleteSyncProps<T> = {
  /** Sugerencias fijas; se filtran localmente por su texto. Excluye `loadOptions`. */
  options: readonly T[];
  /** Solo en el modo asíncrono (excluye `options`). */
  loadOptions?: never;
};
/** Asynchronous suggestions: `loadOptions` owns the filtering; results are not re-filtered. */
type KapiAutocompleteAsyncProps<T> = {
  /** Busca las sugerencias para el texto tipeado; el resultado se muestra tal cual (sin refiltrar). */
  loadOptions: (query: string) => Promise<readonly T[]>;
  /** Solo en el modo síncrono (excluye `loadOptions`). */
  options?: never;
};

export type KapiAutocompleteProps<T> = KapiAutocompleteBaseProps<T> &
  (KapiAutocompleteSyncProps<T> | KapiAutocompleteAsyncProps<T>) &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    | keyof KapiAutocompleteBaseProps<T>
    | "size"
    | "role"
    | "type"
    | "defaultValue"
    | "onSelect"
    | "autoComplete"
    | "aria-expanded"
    | "aria-controls"
    | "aria-activedescendant"
  >;

export type KapiAutocompleteLabels = { noResults: string; loading: string };

export const DEFAULT_AUTOCOMPLETE_LABELS: KapiAutocompleteLabels = {
  noResults: "Sin resultados",
  loading: "Buscando…"
};

/** Vertical space between the input and its portaled menu, in px. */
const MENU_GAP = 6;

type AsyncState<T> = { query: string; options: readonly T[] };

/**
 * Free-text typeahead (ARIA combobox + listbox). Suggestions come from `options` (filtered locally)
 * or `loadOptions` (debounced, with a loading state and a stale-response guard).
 */
export const KapiAutocomplete = <T,>(props: KapiAutocompleteProps<T>) => {
  const {
    value: valueProp,
    defaultValue,
    onChange: onChangeProp,
    onSelect,
    getLabel: getLabelProp,
    getKey,
    renderOption,
    fillOnSelect = true,
    minChars = 0,
    maxResults = 8,
    debounceMs = 250,
    noResultsText: noResultsProp,
    loadingText: loadingProp,
    labels,
    size,
    invalid: invalidProp,
    status: statusProp,
    label,
    required,
    help,
    fieldClassName,
    className,
    ref,
    options,
    loadOptions,
    id,
    onFocus,
    onBlur,
    onKeyDown,
    ...inputRest
  } = props;
  const tx = useLabels("autocomplete", DEFAULT_AUTOCOMPLETE_LABELS, labels);
  const noResultsText = noResultsProp ?? tx.noResults;
  const loadingText = loadingProp ?? tx.loading;

  const field = useKapiField();
  const [value, onChange] = useControllableState(valueProp, defaultValue ?? "", onChangeProp);
  const { invalid, status } = resolveValidation(invalidProp, statusProp);
  const wraps = label != null || Boolean(help);
  const autoId = useId();
  const controlId = id ?? (wraps ? autoId : (field?.controlId ?? autoId));
  const listboxId = `${controlId}-listbox`;
  const helpId = help ? `${controlId}-help` : undefined;
  const optionId = (index: number) => `${controlId}-opt-${index}`;

  const getLabel = getLabelProp ?? (defaultGetLabel as (option: T) => string);
  const setInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      assignRef(ref, node);
    },
    [ref]
  );

  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [asyncState, setAsyncState] = useState<AsyncState<T>>({ query: "", options: [] });
  const [tracker] = useState(createRequestTracker);
  const listRef = useRef<HTMLUListElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Latest async loader/label without re-triggering the debounce effect when the parent passes inline functions.
  const loadRef = useRef(loadOptions);
  useEffect(() => {
    loadRef.current = loadOptions;
  });

  const isAsync = loadOptions !== undefined;
  const open = shouldOpen({ focused, dismissed, query: value, minChars });
  const trimmed = value.trim();

  // Async: debounced load; only the latest request may write results.
  useEffect(() => {
    if (!isAsync || !open) return;
    const query = trimmed;
    const timer = setTimeout(() => {
      const load = loadRef.current;
      if (!load) return;
      const id = tracker.next();
      load(query).then(
        (result) => {
          if (tracker.isCurrent(id)) setAsyncState({ query, options: result });
        },
        () => {
          if (tracker.isCurrent(id)) setAsyncState({ query, options: [] });
        }
      );
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [isAsync, open, trimmed, debounceMs, tracker]);

  // Invalidate in-flight requests when the dropdown closes or the component unmounts.
  useEffect(() => {
    if (!open) tracker.cancel();
    return () => tracker.cancel();
  }, [open, tracker]);

  const loading = isAsync && open && asyncState.query !== trimmed;

  const items = useMemo<readonly T[]>(() => {
    if (isAsync) return asyncState.options.slice(0, maxResults > 0 ? maxResults : undefined);
    return filterOptions(options ?? [], value, getLabel, maxResults);
    // getLabel identity is intentionally ignored: inline getLabel would defeat the memo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAsync, asyncState.options, options, value, maxResults]);

  const visible = loading ? [] : items;
  const active = clampActiveIndex(activeIndex, visible.length);

  // Keep the active option visible while navigating with the keyboard.
  useEffect(() => {
    if (!open || active < 0) return;
    const el = listRef.current?.children[active];
    if (el instanceof HTMLElement && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ block: "nearest" });
    }
  }, [open, active]);

  const showEmpty = open && !loading && visible.length === 0;
  const showMenu = open && (loading || visible.length > 0 || showEmpty);

  // The menu is portaled (fixed, viewport coordinates) so ancestors with overflow can't clip it:
  // the shared engine measures it on open, keeps it aligned on any scroll (capture: nested scrollers) /
  // resize / size change, and flips it above when there is no room below.
  const {
    placement: menuPlace,
    style: menuStyle,
    update: updateMenu
  } = usePlacement({
    open: showMenu,
    anchor: anchorRef,
    floatingRef: menuRef,
    ...AUTOCOMPLETE_MENU_PLACEMENT,
    offset: MENU_GAP
  });
  // Row count / loading changes the menu height.
  useLayoutEffect(() => {
    if (showMenu) updateMenu();
  }, [showMenu, visible.length, loading, updateMenu]);

  const choose = useCallback(
    (option: T) => {
      if (fillOnSelect) onChange(getLabel(option));
      onSelect?.(option);
      setDismissed(true);
      setActiveIndex(-1);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fillOnSelect, onChange, onSelect, getLabelProp]
  );

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
    setDismissed(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        if (!open) {
          setDismissed(false);
          return;
        }
        setActiveIndex(moveActiveIndex(active, visible.length, event.key === "ArrowDown" ? 1 : -1));
        break;
      }
      case "Enter": {
        if (open && active >= 0) {
          event.preventDefault();
          const chosen = visible[active];
          if (chosen !== undefined) choose(chosen);
        }
        break;
      }
      case "Escape": {
        if (open) {
          event.preventDefault();
          event.stopPropagation();
          setDismissed(true);
          setActiveIndex(-1);
        }
        break;
      }
    }
  };

  const handleFocus = (event: FocusEvent<HTMLInputElement>) => {
    setFocused(true);
    setDismissed(false);
    onFocus?.(event);
  };

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    setFocused(false);
    setActiveIndex(-1);
    onBlur?.(event);
  };

  const menuRoot = showMenu ? resolveKapiRoot(anchorRef.current) : null;

  const control = (
    <div ref={anchorRef} className={["kapi-ac", loading && "kapi-ac--loading"].filter(Boolean).join(" ")}>
      <input
        {...inputRest}
        ref={setInputRef}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={showMenu}
        aria-controls={listboxId}
        aria-activedescendant={showMenu && active >= 0 ? optionId(active) : undefined}
        {...fieldControlProps(wraps ? null : field, {
          id: controlId,
          describedBy: joinIds(helpId, inputRest["aria-describedby"]),
          // Su propio `loading` manda: el helper ya resuelve "lo propio gana" sobre el del campo.
          busy: loading || undefined,
          invalid
        })}
        required={required}
        className={inputClasses({ size, status, className })}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        onBlur={handleBlur}
      />
      {loading && <span className="kapi-ac__spinner kapi-spinner kapi-spinner--sm" aria-hidden="true" />}
      {menuRoot &&
        createPortal(
          // Mouse-down is prevented so clicking an option never blurs the input before the click lands.
          <div
            ref={menuRef}
            className="kapi-ac__menu"
            data-side={menuPlace?.side ?? "bottom"}
            style={menuStyle}
            onMouseDown={(event) => event.preventDefault()}
          >
            <ul
              ref={listRef}
              id={listboxId}
              role="listbox"
              className="kapi-ac__list"
              hidden={visible.length === 0}
            >
              {visible.map((option, index) => {
                const text = getLabel(option);
                const isActive = index === active;
                return (
                  <li
                    key={getKey ? getKey(option) : `${text}-${index}`}
                    id={optionId(index)}
                    role="option"
                    aria-selected={isActive}
                    className={["kapi-ac__opt", isActive && "kapi-ac__opt--active"].filter(Boolean).join(" ")}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => choose(option)}
                  >
                    {renderOption
                      ? renderOption(option, { query: value, active: isActive })
                      : highlightParts(text, value).map((part, i) =>
                          part.match ? (
                            <mark key={i} className="kapi-ac__mark">
                              {part.text}
                            </mark>
                          ) : (
                            <span key={i}>{part.text}</span>
                          )
                        )}
                  </li>
                );
              })}
            </ul>
            {(loading || showEmpty) && (
              <div className="kapi-ac__status" role="status" aria-live="polite">
                {loading ? loadingText : noResultsText}
              </div>
            )}
          </div>,
          menuRoot
        )}
    </div>
  );

  if (!wraps) return control;
  return (
    <KapiField
      label={label}
      htmlFor={controlId}
      required={required}
      help={help}
      helpId={helpId}
      status={status}
      className={fieldClassName}
    >
      {control}
    </KapiField>
  );
};
