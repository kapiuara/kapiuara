import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, X } from "lucide-react";
import { resolveSuaveRoot } from "../../hooks/suaveRoot";
import {
  displayLabel,
  filterOptions,
  findTypeaheadIndex,
  flattenOptions,
  indexEntries,
  initialActiveIndex,
  nextActiveIndex,
  normalizeValue,
  selectedOptions,
  toggleValue,
  type CapySelectEntry,
  type CapySelectGroup,
  type CapySelectOption,
  type CapySelectValue,
  type IndexedOption,
  SELECT_MENU_PLACEMENT
} from "./selectLogic";
import { useCapyField } from "./CapyField";
import { assignRef, fieldControlProps, focusLeaves } from "./fieldLogic";
import "./CapySelect.css";
import { useLabels } from "../locale/CapyLocaleProvider";
import { useCapyInputGroup } from "./CapyInputGroup";
import { resolveGroupSize, selectControlId } from "./inputGroupLogic";
import { usePlacement } from "../../hooks/usePlacement";

export type { CapySelectEntry, CapySelectGroup, CapySelectOption };

export type CapySelectSize = "sm" | "md" | "lg";

/** Modo simple (default): el valor es un `string` o `null` (vacío). */
export type CapySelectSingleProps<V extends string = string> = {
  /** Modo simple (`false` u omitido): un solo valor. */
  multiple?: false;
  /** Controlado. `null` = sin selección. */
  value?: V | null;
  /** No controlado: valor inicial. */
  defaultValue?: V | null;
  /** Recibe el valor elegido, o `null` al limpiar. */
  onChange?: (value: V | null) => void;
};

/** Modo múltiple: el valor es siempre un arreglo (vacío = sin selección). */
export type CapySelectMultiProps<V extends string = string> = {
  multiple: true;
  /** Controlado. */
  value?: V[];
  /** No controlado: valor inicial. */
  defaultValue?: V[];
  /** Recibe la selección completa. */
  onChange?: (value: V[]) => void;
};

/**
 * Props de `CapySelect`. El tipo de `value` / `onChange` depende de `multiple`. `T` tipa
 * `option.data`; `V` permite estrechar el valor a una unión literal (se infiere de `value`/`onChange`).
 */
export type CapySelectProps<T = unknown, V extends string = string> = CapySelectBaseProps<T> &
  (CapySelectSingleProps<V> | CapySelectMultiProps<V>);

/** Props comunes a ambos modos. */
export interface CapySelectBaseProps<T = unknown> {
  /** Opciones (`{ value, label }`) o grupos (`{ label, options }`). */
  options: CapySelectEntry<T>[];
  /** Filtrar tipeando. Default `true`. */
  searchable?: boolean;
  /** Muestra el botón de limpiar cuando hay valor. */
  clearable?: boolean;
  /** Deshabilita el control. */
  disabled?: boolean;
  /** Estado de carga: spinner en el control y `loadingMessage` en el menú. */
  loading?: boolean;
  /** Gana sobre `labels.placeholder` ("Seleccionar…"). */
  placeholder?: string;
  /** Escala compartida con inputs y botones (misma altura por token). Default `md`. */
  size?: CapySelectSize;
  /** Contenido rico de cada opción en el menú (ícono, título, sub-label). */
  renderOption?: (opt: CapySelectOption<T>) => ReactNode;
  /** Gana sobre `labels.noOptions` ("Sin opciones"). */
  noOptionsMessage?: string;
  /** Gana sobre `labels.loading` ("Cargando…"). */
  loadingMessage?: string;
  /** Nombre del campo: con `name` el valor viaja en el `<form>` en inputs ocultos. */
  name?: string;
  /** `id` del control enfocable (no del envoltorio): `className`/`style` van al envoltorio. */
  id?: string;
  /** Clase del envoltorio. */
  className?: string;
  /** Estilos en línea del envoltorio. */
  style?: CSSProperties;
  /** Nombre accesible cuando no hay `<label>` asociado (o `CapyField`). */
  "aria-label"?: string;
  /** Textos fijos (limpiar, quitar chip, placeholder y estados del menú). */
  labels?: Partial<CapySelectLabels>;
  /** Ref al elemento enfocable (el input si hay búsqueda; el combobox si no). */
  ref?: Ref<HTMLElement>;
  /** Se dispara cuando el foco sale del control (moverse dentro de él o de su menú no cuenta). */
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
}

/** Separación entre el control y su menú, en px. */
const MENU_GAP = 6;
/** Ventana para acumular teclas del typeahead, en ms. */
const TYPEAHEAD_MS = 500;

/** Clases del contenedor. Pura y exportada para testear. */
export const selectClasses = ({
  size = "md",
  open,
  disabled,
  multi,
  className
}: {
  size?: CapySelectSize;
  open?: boolean;
  disabled?: boolean;
  multi?: boolean;
  className?: string;
}): string =>
  [
    "capysel",
    `capysel--${size}`,
    open && "capysel--open",
    disabled && "capysel--disabled",
    multi && "capysel--multi",
    className
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Select de Suave: combobox ARIA nativo (sin dependencias). Menú portaleado a `.capy-suave`
 * (escapa tablas/overflow), búsqueda sin acentos, teclado completo, grupos y múltiple con chips.
 */
export type CapySelectLabels = {
  /** Botón que vacía la selección. */
  clear: string;
  /** Prefijo del quitar de cada chip en modo múltiple ("Quitar Medicina"). */
  remove: string;
  placeholder: string;
  noOptions: string;
  loading: string;
};

export const DEFAULT_SELECT_LABELS: CapySelectLabels = {
  clear: "Limpiar selección",
  remove: "Quitar",
  placeholder: "Seleccionar…",
  noOptions: "Sin opciones",
  loading: "Cargando…"
};

/** Select de Suave: búsqueda, grupos, modo múltiple con chips, teclado y typeahead de WAI-ARIA. */
export const CapySelect = <T = unknown, V extends string = string>(props: CapySelectProps<T, V>) => {
  const {
    options,
    value: valueProp,
    defaultValue,
    multiple = false,
    searchable = true,
    clearable = false,
    disabled = false,
    loading = false,
    placeholder: placeholderProp,
    size: sizeProp,
    renderOption,
    noOptionsMessage: noOptionsProp,
    loadingMessage: loadingProp,
    name,
    id,
    className,
    style,
    "aria-label": ariaLabel,
    labels,
    ref,
    onBlur
  } = props;
  // La unión de props garantiza que el valor emitido coincide con el modo (normalizeValue).
  const onChange = props.onChange as ((value: CapySelectValue) => void) | undefined;
  const tx = useLabels("select", DEFAULT_SELECT_LABELS, labels);
  const placeholder = placeholderProp ?? tx.placeholder;
  const noOptionsMessage = noOptionsProp ?? tx.noOptions;
  const loadingMessage = loadingProp ?? tx.loading;
  // Dentro de un `CapyInputGroup` sin tamaño propio, toma el del grupo.
  const group = useCapyInputGroup();
  const size = resolveGroupSize(sizeProp, group?.size) ?? "md";

  const field = useCapyField();
  const autoId = useId();
  const controlId = selectControlId({
    id,
    fieldControlId: field?.controlId,
    autoId,
    inGroup: group !== null
  });
  const listboxId = `${controlId}-listbox`;
  const valueTextId = `${controlId}-value`;
  const optionId = (index: number) => `${controlId}-opt-${index}`;

  // Controlado-o-interno: si llega `value` manda el padre; si no, estado interno sembrado por `defaultValue`.
  const isControlled = valueProp !== undefined;
  const [innerValue, setInnerValue] = useState<CapySelectValue>(() => normalizeValue(defaultValue, multiple));
  const current = normalizeValue(isControlled ? valueProp : innerValue, multiple);
  const currentValues = useMemo(() => normalizeValue(current, true) as string[], [current]);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const comboRef = useRef<HTMLDivElement | null>(null);
  const setInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      assignRef(ref, node);
    },
    [ref]
  );
  const setComboRef = useCallback(
    (node: HTMLDivElement | null) => {
      comboRef.current = node;
      assignRef(ref, node);
    },
    [ref]
  );
  const menuRef = useRef<HTMLDivElement>(null);
  const typeahead = useRef<{ buffer: string; timer: ReturnType<typeof setTimeout> | undefined }>({
    buffer: "",
    timer: undefined
  });

  const selected = useMemo(() => selectedOptions(options, current), [options, current]);
  const filtered = useMemo(
    () => (searchable ? filterOptions(options, query) : options),
    [options, query, searchable]
  );
  const flat = useMemo(() => flattenOptions(filtered), [filtered]);
  const rows = useMemo(() => indexEntries(filtered), [filtered]);
  const active = activeIndex >= 0 && activeIndex < flat.length ? activeIndex : -1;

  const showMenu = open && !disabled;
  const hasValue = selected.length > 0;
  const showQuery = searchable && query !== "";
  const message = loading ? loadingMessage : flat.length === 0 ? noOptionsMessage : null;

  const focusControl = () => (searchable ? inputRef.current : comboRef.current)?.focus();

  useEffect(
    () => () => {
      clearTimeout(typeahead.current.timer);
    },
    []
  );

  // Si se deshabilita con el menú abierto, se cierra.
  useEffect(() => {
    if (disabled) {
      setOpen(false);
      setQuery("");
    }
  }, [disabled]);

  const commit = useCallback(
    (next: CapySelectValue) => {
      if (!isControlled) setInnerValue(next);
      onChange?.(next);
    },
    [isControlled, onChange]
  );

  const closeMenu = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(-1);
  }, []);

  const openMenu = (edge: "selected" | "first" | "last" = "selected") => {
    if (disabled) return;
    setOpen(true);
    setActiveIndex(initialActiveIndex(flat, currentValues, edge));
  };

  const choose = (option: CapySelectOption<T>) => {
    if (option.disabled) return;
    const next = toggleValue(current, option.value, multiple);
    if (!multiple && next === current) {
      closeMenu();
      return;
    }
    commit(next);
    if (multiple) {
      // Múltiple: el menú sigue abierto y la búsqueda se limpia para elegir otra.
      setQuery("");
      setActiveIndex(initialActiveIndex(flattenOptions(options), [option.value], "selected"));
      inputRef.current?.focus();
    } else {
      closeMenu();
    }
  };

  const removeValue = (optionValue: string) => {
    commit((currentValues as string[]).filter((v) => v !== optionValue));
  };

  const clearAll = () => {
    commit(multiple ? [] : null);
    setQuery("");
    focusControl();
  };

  // Menú portaleado (fixed, coordenadas de viewport) con el motor único: se mide al abrir, con scroll
  // (capture: scrollers anidados) / resize y cambios de tamaño. Se da vuelta hacia arriba si abajo no entra.
  const {
    placement: menuPlace,
    style: menuStyle,
    update: updateMenu
  } = usePlacement({
    open: showMenu,
    anchor: wrapRef,
    floatingRef: menuRef,
    ...SELECT_MENU_PLACEMENT,
    offset: MENU_GAP
  });
  // Cambió la cantidad de filas o el mensaje: el alto del menú cambia.
  useLayoutEffect(() => {
    if (showMenu) updateMenu();
  }, [showMenu, flat.length, message, updateMenu]);

  // Cierre por click fuera (el menú está portaleado, así que no es hijo del wrapper en el DOM).
  useEffect(() => {
    if (!showMenu) return;
    const onDown = (event: globalThis.MouseEvent) => {
      const target = event.target as Node | null;
      if (target && (wrapRef.current?.contains(target) || menuRef.current?.contains(target))) return;
      closeMenu();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [showMenu, closeMenu]);

  // La opción activa siempre visible al navegar con teclado.
  useEffect(() => {
    if (!showMenu || active < 0) return;
    const el = menuRef.current?.querySelector<HTMLElement>(`[data-capysel-index="${active}"]`);
    if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "nearest" });
  }, [showMenu, active]);

  const handleWrapMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    const target = event.target as HTMLElement;
    // El menú está portaleado pero sus eventos de React burbujean hasta acá: un mousedown en una
    // opción no debe cerrar el menú antes de su click (si no, elegir con el mouse no hace nada).
    if (menuRef.current?.contains(target)) return;
    // Los botones internos (quitar chip, limpiar) resuelven en su click; acá solo evitamos perder foco.
    if (target.closest("[data-capysel-action]")) {
      event.preventDefault();
      return;
    }
    if (target === inputRef.current) {
      if (!open) openMenu();
      return;
    }
    event.preventDefault();
    focusControl();
    if (open) closeMenu();
    else openMenu();
  };

  const handleInputChange = (text: string) => {
    setQuery(text);
    setOpen(true);
    setActiveIndex(nextActiveIndex(-1, "first", flattenOptions(filterOptions(options, text))));
  };

  const handleTypeahead = (key: string) => {
    const state = typeahead.current;
    clearTimeout(state.timer);
    state.buffer += key;
    state.timer = setTimeout(() => {
      state.buffer = "";
    }, TYPEAHEAD_MS);
    const index = findTypeaheadIndex(
      flat,
      state.buffer,
      open ? active : flat.findIndex((o) => currentValues.includes(o.value))
    );
    if (index < 0) return;
    if (!open) setOpen(true);
    setActiveIndex(index);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (disabled) return;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        if (!open) {
          openMenu(event.key === "ArrowDown" ? "selected" : "last");
          return;
        }
        setActiveIndex(nextActiveIndex(active, event.key === "ArrowDown" ? "next" : "prev", flat));
        break;
      }
      case "Home":
      case "End": {
        if (!open) break;
        event.preventDefault();
        setActiveIndex(nextActiveIndex(active, event.key === "Home" ? "first" : "last", flat));
        break;
      }
      case "Enter": {
        if (open) {
          event.preventDefault();
          const option = active >= 0 ? flat[active] : undefined;
          if (option) choose(option);
        } else if (!searchable) {
          event.preventDefault();
          openMenu();
        }
        break;
      }
      case " ": {
        // En el select sin búsqueda la barra espaciadora abre / elige (en el buscador es un carácter más).
        if (searchable) break;
        event.preventDefault();
        if (!open) openMenu();
        else {
          const option = active >= 0 ? flat[active] : undefined;
          if (option) choose(option);
        }
        break;
      }
      case "Escape": {
        if (open) {
          event.preventDefault();
          event.stopPropagation();
          closeMenu();
        }
        break;
      }
      case "Tab": {
        // Sin preventDefault: el foco sale naturalmente; solo cerramos.
        if (open) closeMenu();
        break;
      }
      case "Backspace": {
        if (multiple && query === "" && currentValues.length > 0) {
          event.preventDefault();
          removeValue(currentValues[currentValues.length - 1]!);
        }
        break;
      }
      default: {
        if (!searchable && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          event.preventDefault();
          handleTypeahead(event.key);
        }
      }
    }
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    // El foco que va a una parte del propio control (chip, limpiar, menú portaleado) no es salir.
    if (!focusLeaves(event.relatedTarget, wrapRef.current, menuRef.current)) return;
    if (open) closeMenu();
    onBlur?.(event);
  };

  const menuRoot = showMenu ? resolveSuaveRoot(wrapRef.current) : null;

  const renderItem = ({ option, index }: IndexedOption<T>) => {
    const isSelected = currentValues.includes(option.value);
    const isActive = index === active;
    return (
      <li
        key={`${option.value}-${index}`}
        id={optionId(index)}
        role="option"
        aria-selected={isSelected}
        aria-disabled={option.disabled || undefined}
        data-capysel-index={index}
        className={[
          "capysel__opt",
          isActive && "capysel__opt--active",
          isSelected && "capysel__opt--selected",
          option.disabled && "capysel__opt--disabled"
        ]
          .filter(Boolean)
          .join(" ")}
        onMouseMove={() => {
          if (!option.disabled && !isActive) setActiveIndex(index);
        }}
        onClick={() => choose(option)}
      >
        <span className="capysel__opt-body">{renderOption ? renderOption(option) : option.label}</span>
        {isSelected && <Check className="capysel__check" size={15} strokeWidth={2.4} aria-hidden="true" />}
      </li>
    );
  };

  // Comunes al elemento que lleva role="combobox" (el input si hay búsqueda; el div si no).
  const comboAria = {
    role: "combobox" as const,
    // id, ayuda, invalid y required del `CapyField` que lo envuelve; sin campo, solo lo propio.
    ...fieldControlProps(field, {
      id: controlId,
      describedBy: valueTextId,
      labelable: searchable,
      ariaLabel
    }),
    "aria-haspopup": "listbox" as const,
    "aria-expanded": showMenu,
    "aria-controls": showMenu ? listboxId : undefined,
    "aria-activedescendant": showMenu && active >= 0 ? optionId(active) : undefined,
    "aria-label": ariaLabel,
    "aria-disabled": disabled || undefined,
    "aria-busy": loading || undefined
  };

  const placeholderNode = !hasValue && !showQuery && (
    <span className="capysel__placeholder" aria-hidden="true">
      {placeholder}
    </span>
  );

  return (
    <div
      ref={wrapRef}
      className={selectClasses({ size, open: showMenu, disabled, multi: multiple, className })}
      style={style}
      onMouseDown={handleWrapMouseDown}
    >
      <div className="capysel__values">
        {multiple &&
          selected.map((opt) => (
            <span key={opt.value} className="capysel__chip">
              <span className="capysel__chip-label">{opt.label}</span>
              <button
                type="button"
                tabIndex={-1}
                data-capysel-action
                className="capysel__chip-x"
                aria-label={`${tx.remove} ${opt.label}`}
                disabled={disabled}
                onClick={() => removeValue(opt.value)}
              >
                <X size={12} strokeWidth={2.6} aria-hidden="true" />
              </button>
            </span>
          ))}

        {searchable ? (
          <div className="capysel__inputwrap">
            {!multiple && hasValue && !showQuery && (
              <span className="capysel__single" aria-hidden="true">
                {selected[0]?.label}
              </span>
            )}
            {placeholderNode}
            <input
              {...comboAria}
              ref={setInputRef}
              type="text"
              className="capysel__input"
              autoComplete="off"
              aria-autocomplete="list"
              disabled={disabled}
              value={query}
              onChange={(event) => handleInputChange(event.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
            />
          </div>
        ) : (
          <div
            {...comboAria}
            ref={setComboRef}
            className="capysel__combo"
            tabIndex={disabled ? -1 : 0}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
          >
            {!multiple && hasValue && (
              <span className="capysel__single" aria-hidden="true">
                {selected[0]?.label}
              </span>
            )}
            {placeholderNode}
          </div>
        )}
      </div>

      {/* Valor para lectores de pantalla (el visible es aria-hidden). */}
      <span id={valueTextId} className="capysel__sr">
        {displayLabel(selected, placeholder)}
      </span>

      {loading && <span className="capysel__spinner capy-spinner capy-spinner--sm" aria-hidden="true" />}
      {clearable && hasValue && !disabled && (
        <button
          type="button"
          tabIndex={-1}
          data-capysel-action
          className="capysel__clear"
          aria-label={tx.clear}
          onClick={clearAll}
        >
          <X size={15} strokeWidth={2.4} aria-hidden="true" />
        </button>
      )}
      <span className="capysel__caret" aria-hidden="true">
        <ChevronDown size={17} strokeWidth={2.2} />
      </span>

      {name &&
        (multiple ? (
          currentValues.map((v) => <input key={v} type="hidden" name={name} value={v} />)
        ) : (
          <input type="hidden" name={name} value={(current as string | null) ?? ""} />
        ))}

      {menuRoot &&
        createPortal(
          // mousedown prevenido: elegir una opción nunca le saca el foco al control antes del click.
          <div
            ref={menuRef}
            className={`capysel__menu capysel__menu--${menuPlace?.side === "top" ? "top" : "bottom"}${group ? " capysel__menu--hug" : ""}`}
            style={menuStyle}
            onMouseDown={(event) => event.preventDefault()}
          >
            <ul
              id={listboxId}
              role="listbox"
              aria-multiselectable={multiple || undefined}
              aria-label={ariaLabel}
              className="capysel__list"
              hidden={flat.length === 0 || loading}
            >
              {!loading &&
                rows.map((row) =>
                  row.kind === "option" ? (
                    renderItem(row.item)
                  ) : (
                    <li key={row.key} role="presentation" className="capysel__group">
                      <div className="capysel__group-label" aria-hidden="true">
                        {row.label}
                      </div>
                      <ul role="group" aria-label={row.label} className="capysel__group-list">
                        {row.items.map(renderItem)}
                      </ul>
                    </li>
                  )
                )}
            </ul>
            {message && (
              <div className="capysel__status" role="status" aria-live="polite">
                {message}
              </div>
            )}
          </div>,
          menuRoot
        )}
    </div>
  );
};
