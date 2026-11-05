import {
  useCallback,
  useEffect,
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
import { useOwnField } from "./ownField";
import { assignRef, fieldControlProps, joinIds, resolveReadOnly, resolveValidation } from "./fieldLogic";
import { inputClasses, type KapiInputSize } from "./KapiInput";
import type { KapiFieldStatus } from "./KapiField";
import {
  clampActiveIndex,
  defaultGetLabel,
  filterOptions,
  highlightParts,
  AUTOCOMPLETE_MENU_PLACEMENT,
  shouldOpen
} from "./autocompleteLogic";
import { enabledIndexes, nextEnabledIndex } from "../overlays/menuKeyboardLogic";
import "./KapiAutocomplete.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import { usePlacement } from "../../hooks/usePlacement";
import { useControllableState } from "../../hooks/useControllableState";
import { useAsyncLoader, type AsyncLoaderSlot } from "../../hooks/useAsyncLoader";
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
  /** Espera tras la última tecla antes de llamar a `loadOptions`, en ms. @default 250 */
  loadDelay?: number | undefined;
  /**
   * Espera antes de `loadOptions`, en ms.
   * @deprecated Usa `loadDelay`.
   */
  debounceMs?: number | undefined;
  /** Texto del menú sin resultados. Gana sobre `labels.noResults` ("Sin resultados"). */
  emptyMessage?: ReactNode | undefined;
  /** Texto del menú mientras carga. Gana sobre `labels.loading` ("Buscando…"). */
  loadingMessage?: ReactNode | undefined;
  /**
   * Texto del menú sin resultados.
   * @deprecated Usa `emptyMessage`.
   */
  noResultsText?: string | undefined;
  /**
   * Texto del menú mientras carga.
   * @deprecated Usa `loadingMessage`.
   */
  loadingText?: string | undefined;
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
  /**
   * Busca las sugerencias para el texto tipeado; el resultado se muestra tal cual (sin refiltrar).
   * El segundo argumento trae `signal`, que se aborta cuando el pedido queda viejo (otra búsqueda, cerrar o
   * desmontar): pasarlo a `fetch` cancela la request. Un loader que solo recibe la búsqueda sigue sirviendo.
   */
  loadOptions: (query: string, context: { signal: AbortSignal }) => Promise<readonly T[]>;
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
/** Punto de partida async: búsqueda vacía sin sugerencias (no muestra "Buscando…" al enfocar). */
const EMPTY_ASYNC: AsyncLoaderSlot<readonly never[]> = { key: "", data: [], error: false };

/**
 * Free-text typeahead (ARIA combobox + listbox). Suggestions come from `options` (filtered locally)
 * or `loadOptions` (debounced, with a loading state; a stale request is aborted and never writes).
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
    loadDelay,
    debounceMs,
    emptyMessage,
    loadingMessage,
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
    readOnly: readOnlyProp,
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
  // Canónico > alias deprecado > textos del locale.
  const noResultsText = emptyMessage ?? noResultsProp ?? tx.noResults;
  const loadingText = loadingMessage ?? loadingProp ?? tx.loading;
  const delay = loadDelay ?? debounceMs ?? 250;

  const [value, onChange] = useControllableState(valueProp, defaultValue ?? "", onChangeProp);
  const { invalid, status } = resolveValidation(invalidProp, statusProp);
  const own = useOwnField({
    id,
    label,
    help,
    required,
    invalid: invalidProp,
    status: statusProp,
    readOnly: readOnlyProp,
    fieldClassName
  });
  const readOnly = resolveReadOnly(readOnlyProp, own.field);
  const controlId = own.controlId ?? own.autoId;
  const listboxId = `${controlId}-listbox`;
  const { helpId } = own;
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
  const listRef = useRef<HTMLUListElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const isAsync = loadOptions !== undefined;
  // Solo lectura: se enfoca y se copia, pero no sugiere.
  const open = !readOnly && shouldOpen({ focused, dismissed, query: value, minChars });
  const trimmed = value.trim();

  // Async: con debounce y solo el último pedido escribe (el viejo se aborta). Vuelve a pedir al abrir aunque
  // el texto no cambie, mostrando lo anterior; un error cuenta como sin resultados.
  const asyncLoad = useAsyncLoader<readonly T[]>({
    query: trimmed,
    enabled: isAsync && open,
    load: loadOptions,
    delay,
    revalidate: true,
    initial: EMPTY_ASYNC
  });
  const asyncState = asyncLoad.last ?? EMPTY_ASYNC;

  const loading = isAsync && open && asyncState.key !== trimmed;

  const items = useMemo<readonly T[]>(() => {
    if (isAsync) return (asyncState.data ?? []).slice(0, maxResults > 0 ? maxResults : undefined);
    return filterOptions(options ?? [], value, getLabel, maxResults);
    // getLabel identity is intentionally ignored: inline getLabel would defeat the memo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAsync, asyncState.data, options, value, maxResults]);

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
        setActiveIndex(
          nextEnabledIndex(
            active,
            event.key === "ArrowDown" ? "next" : "prev",
            enabledIndexes(visible.length)
          )
        );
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
        {...fieldControlProps(own.outer, {
          id: controlId,
          describedBy: joinIds(helpId, inputRest["aria-describedby"]),
          // Su propio `loading` manda: el helper ya resuelve "lo propio gana" sobre el del campo.
          busy: loading || undefined,
          invalid
        })}
        required={required}
        readOnly={readOnly || undefined}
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

  return own.wrap(control);
};
