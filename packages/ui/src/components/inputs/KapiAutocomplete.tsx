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
import {
  assignRef,
  fieldControlProps,
  joinIds,
  resolveReadOnly,
  resolveFieldMessage,
  type KapiFieldHelpPosition
} from "./fieldLogic";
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
import "./inputAutofill.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import { usePlacement } from "../../hooks/usePlacement";
import { useControllableState } from "../../hooks/useControllableState";
import { useAsyncLoader, type AsyncLoaderSlot } from "../../hooks/useAsyncLoader";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import { AUTOCOMPLETE_SLOTS } from "./autocompleteSlots";
import type { KapiClassNames } from "../slotCatalog";
import type { KapiSize } from "../scaleLogic";

/** Partes de `KapiAutocomplete` que acepta `classNames`. */
export type KapiAutocompleteClassNames = KapiClassNames<"autocomplete">;

export type KapiAutocompleteRenderContext = {
  /** Texto actual del input (para resaltar a medida). */
  query: string;
  /** Si esta opción es la activa (por teclado o hover). */
  active: boolean;
};

type KapiAutocompleteBaseProps<T> = {
  /** Texto del input; con él el campo es controlado. */
  value?: string | undefined;
  /** Valor inicial sin controlar (sin `value`): el campo guarda el texto tipeado. @default "" */
  defaultValue?: string | undefined;
  /** Recibe el texto nuevo en cada tecla, y el texto de la opción al elegirla (ver `fillOnSelect`). */
  onChange?: ((text: string) => void) | undefined;
  /** Se llama al elegir una sugerencia (Enter o clic). */
  onSelect?: ((option: T) => void) | undefined;
  /** Texto de una opción. Por defecto, el string mismo o su propiedad `label`. */
  getLabel?: ((option: T) => string) | undefined;
  /** Key estable de React de una opción. Por defecto, su texto. */
  getKey?: ((option: T) => string | number) | undefined;
  /** Contenido a medida de una opción. Por defecto, su texto con el fragmento buscado resaltado. */
  renderOption?: ((option: T, context: KapiAutocompleteRenderContext) => ReactNode) | undefined;
  /** Al elegir, escribe el texto de la opción en el input vía `onChange`. @default true */
  fillOnSelect?: boolean | undefined;
  /** Mínimo de caracteres (sin espacios en los bordes) para abrir el menú y disparar la carga async. @default 0 */
  minChars?: number | undefined;
  /** Máximo de sugerencias visibles. @default 8 */
  maxResults?: number | undefined;
  /** Espera tras la última tecla antes de llamar a `loadOptions`, en ms. @default 250 */
  loadDelay?: number | undefined;
  /** Texto del menú sin resultados. Gana sobre `labels.noResults` ("Sin resultados"). */
  emptyMessage?: ReactNode | undefined;
  /** Texto del menú mientras carga. Gana sobre `labels.loading` ("Buscando…"). */
  loadingMessage?: ReactNode | undefined;
  /** Textos fijos (clave `autocomplete` del locale). */
  labels?: KapiLabelsOverride<KapiAutocompleteLabels> | undefined;
  /** Tamaño del campo: `sm` · `md` · `lg`. */
  size?: KapiInputSize | undefined;
  /** Marca el campo inválido: borde rojo, `aria-invalid` y la ayuda en color de error. Gana sobre `status`. */
  invalid?: boolean | undefined;
  /** Validación no erróneo (`ok`, `pending`): borde y ayuda. Para marcar un error usa `invalid`. */
  status?: KapiFieldStatus | undefined;
  /** Etiqueta visible; con ella (o `help`) el input se envuelve en un `KapiField`. */
  label?: ReactNode;
  /** Marca el campo obligatorio (`required` en el input y en el `KapiField`). */
  required?: boolean | undefined;
  /** Texto de ayuda o error bajo el campo. */
  help?: ReactNode;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Es lo que entregan las librerías de formularios: un mensaje, no un booleano.
   * Un error que React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid` y `status`.
   */
  error?: ReactNode | undefined;
  /** Clase del `KapiField` propio (con `label` o `help`). `className` va al input. */
  fieldClassName?: string | undefined;
  /**
   * Dónde va la ayuda del campo propio: `below` bajo el control, `above` entre la etiqueta y el
   * control. El mensaje de `error` queda siempre abajo.
   * @default "below"
   */
  helpPosition?: KapiFieldHelpPosition | undefined;
  /**
   * Tamaño de la etiqueta, en la escala compartida (`xs` … `xl`). Con ella escalan juntos su letra,
   * el espacio hasta el control y la letra de la ayuda. `lg` y `xl` son para el título de una
   * pregunta en una encuesta.
   * @default "md"
   */
  labelSize?: KapiSize | undefined;
  /**
   * Con `false` el mensaje de `error` no lleva `role="alert"`: sigue atado al control por
   * `aria-describedby`. Para un formulario con `KapiErrorSummary`, que ya anuncia una vez.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
  /** Clases por parte: `classNames={{ option: "mi-opcion" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiAutocompleteClassNames | undefined;
  /** Clase del `<input>` (la del envoltorio va en `fieldClassName`). */
  className?: string | undefined;
  /** Ref al `<input>` (React 19 pasa `ref` como prop). */
  ref?: Ref<HTMLInputElement> | undefined;
};

/** Sugerencias síncronas: se filtran localmente por su texto. */
type KapiAutocompleteSyncProps<T> = {
  /** Sugerencias fijas; se filtran localmente por su texto. Excluye `loadOptions`. */
  options: readonly T[];
  /** Solo en el modo asíncrono (excluye `options`). */
  loadOptions?: never | undefined;
};
/** Sugerencias asíncronas: `loadOptions` decide el filtro; el resultado no se vuelve a filtrar. */
type KapiAutocompleteAsyncProps<T> = {
  /**
   * Busca las sugerencias para el texto tipeado; el resultado se muestra tal cual (sin refiltrar).
   * El segundo argumento trae `signal`, que se aborta cuando el pedido queda viejo (otra búsqueda, cerrar o
   * desmontar): pasarlo a `fetch` cancela la request. Un loader que solo recibe la búsqueda sigue sirviendo.
   */
  loadOptions: (query: string, context: { signal: AbortSignal }) => Promise<readonly T[]>;
  /** Solo en el modo síncrono (excluye `loadOptions`). */
  options?: never | undefined;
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

/** Espacio vertical entre el input y su menú portaleado, en px. */
const MENU_GAP = 6;
/** Punto de partida async: búsqueda vacía sin sugerencias (no muestra "Buscando…" al enfocar). */
const EMPTY_ASYNC: AsyncLoaderSlot<readonly never[]> = { key: "", data: [], error: false };

/**
 * Texto libre con sugerencias (combobox + listbox ARIA). Las sugerencias salen de `options` (filtradas
 * localmente) o de `loadOptions` (con espera tras la última tecla y estado de carga; un pedido viejo se
 * aborta y nunca escribe).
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
    emptyMessage,
    loadingMessage,
    labels,
    size,
    invalid: invalidProp,
    status: statusProp,
    label,
    required,
    help,
    error,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    className,
    classNames,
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
  const noResultsText = emptyMessage ?? tx.noResults;
  const loadingText = loadingMessage ?? tx.loading;
  const delay = loadDelay ?? 250;

  const [value, onChange] = useControllableState(valueProp, defaultValue ?? "", onChangeProp);
  const { invalid, status } = resolveFieldMessage(error, help, invalidProp, statusProp);
  const own = useOwnField({
    id,
    label,
    help,
    error,
    required,
    invalid: invalidProp,
    status: statusProp,
    readOnly: readOnlyProp,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    takesError: "error" in props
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
    el?.scrollIntoView?.({ block: "nearest" });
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
        // Enter while an IME composes confirms the composed text, not the highlighted option.
        if (open && active >= 0 && !event.nativeEvent.isComposing) {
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
    <div ref={anchorRef} {...slot(AUTOCOMPLETE_SLOTS, "root", classNames, loading && "kapi-ac--loading")}>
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
      {loading && (
        <span
          {...slot(AUTOCOMPLETE_SLOTS, "spinner", classNames, "kapi-spinner kapi-spinner--sm")}
          aria-hidden="true"
        />
      )}
      {menuRoot &&
        createPortal(
          // Mouse-down is prevented so clicking an option never blurs the input before the click lands.
          <div
            ref={menuRef}
            {...slot(AUTOCOMPLETE_SLOTS, "menu", classNames)}
            data-side={menuPlace?.side ?? "bottom"}
            style={menuStyle}
            onMouseDown={(event) => event.preventDefault()}
          >
            <ul
              ref={listRef}
              id={listboxId}
              role="listbox"
              {...slot(AUTOCOMPLETE_SLOTS, "list", classNames)}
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
                    {...slot(AUTOCOMPLETE_SLOTS, "option", classNames, isActive && "kapi-ac__opt--active")}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => choose(option)}
                  >
                    {renderOption
                      ? renderOption(option, { query: value, active: isActive })
                      : highlightParts(text, value).map((part, i) =>
                          part.match ? (
                            <mark key={i} {...slot(AUTOCOMPLETE_SLOTS, "mark", classNames)}>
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
            {/* Montado siempre: se anuncia el texto que cambia, no una región que aparece ya escrita. */}
            <div {...slot(AUTOCOMPLETE_SLOTS, "status", classNames)} role="status" aria-live="polite">
              {loading ? loadingText : showEmpty ? noResultsText : null}
            </div>
          </div>,
          menuRoot
        )}
    </div>
  );

  return own.wrap(control);
};
