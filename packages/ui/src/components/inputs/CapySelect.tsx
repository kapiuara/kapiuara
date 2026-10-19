import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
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
  placeMenu,
  selectedOptions,
  toggleValue,
  type CapySelectEntry,
  type CapySelectGroup,
  type CapySelectOption,
  type CapySelectValue,
  type IndexedOption,
  type MenuPlacement
} from "./selectLogic";
import { useCapyField } from "./CapyField";
import { assignRef, fieldControlProps } from "./fieldLogic";
import "./CapySelect.css";
import { withLabels } from "../labelsLogic";
import { useCapyInputGroup } from "./CapyInputGroup";
import { resolveGroupSize, selectControlId } from "./inputGroupLogic";
import { onViewportChange } from "../../hooks/rafThrottle";

export type { CapySelectEntry, CapySelectGroup, CapySelectOption };

export type CapySelectSize = "sm" | "md" | "lg";

export interface CapySelectProps<T = unknown> {
  options: CapySelectEntry<T>[];
  /** Controlado: `string[]` si `isMulti`. */
  value?: string | string[] | null;
  /** No controlado: valor inicial. */
  defaultValue?: string | string[] | null;
  onChange?: (value: string | string[] | null) => void;
  isMulti?: boolean;
  /** Filtrar tipeando. Default `true`. */
  isSearchable?: boolean;
  isClearable?: boolean;
  isDisabled?: boolean;
  isLoading?: boolean;
  /** Default "Seleccionar…". */
  placeholder?: string;
  /** Escala compartida con inputs y botones (misma altura por token). Default `md`. */
  size?: CapySelectSize;
  /** Contenido rico de cada opción en el menú (ícono, título, sub-label). */
  renderOption?: (opt: CapySelectOption<T>) => ReactNode;
  /** Default "Sin opciones". */
  noOptionsMessage?: string;
  /** Default "Cargando…". */
  loadingMessage?: string;
  name?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
  /** Textos fijos (limpiar y quitar chip). */
  labels?: Partial<CapySelectLabels>;
  /** Ref al elemento enfocable (el input si hay búsqueda; el combobox si no). */
  ref?: Ref<HTMLElement>;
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
};

export const DEFAULT_SELECT_LABELS: CapySelectLabels = { clear: "Limpiar selección", remove: "Quitar" };

export const CapySelect = <T = unknown,>(props: CapySelectProps<T>) => {
  const {
    options,
    value: valueProp,
    defaultValue,
    onChange,
    isMulti = false,
    isSearchable = true,
    isClearable = false,
    isDisabled = false,
    isLoading = false,
    placeholder = "Seleccionar…",
    size: sizeProp,
    renderOption,
    noOptionsMessage = "Sin opciones",
    loadingMessage = "Cargando…",
    name,
    id,
    className,
    "aria-label": ariaLabel,
    labels,
    ref
  } = props;
  const tx = withLabels(DEFAULT_SELECT_LABELS, labels);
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
  const [innerValue, setInnerValue] = useState<CapySelectValue>(() => normalizeValue(defaultValue, isMulti));
  const current = normalizeValue(isControlled ? valueProp : innerValue, isMulti);
  const currentValues = useMemo(() => normalizeValue(current, true) as string[], [current]);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuPos, setMenuPos] = useState<MenuPlacement>({ top: 0, left: 0, width: 0, placement: "bottom" });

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
    () => (isSearchable ? filterOptions(options, query) : options),
    [options, query, isSearchable]
  );
  const flat = useMemo(() => flattenOptions(filtered), [filtered]);
  const rows = useMemo(() => indexEntries(filtered), [filtered]);
  const active = activeIndex >= 0 && activeIndex < flat.length ? activeIndex : -1;

  const showMenu = open && !isDisabled;
  const hasValue = selected.length > 0;
  const showQuery = isSearchable && query !== "";
  const message = isLoading ? loadingMessage : flat.length === 0 ? noOptionsMessage : null;

  const focusControl = () => (isSearchable ? inputRef.current : comboRef.current)?.focus();

  useEffect(
    () => () => {
      clearTimeout(typeahead.current.timer);
    },
    []
  );

  // Si se deshabilita con el menú abierto, se cierra.
  useEffect(() => {
    if (isDisabled) {
      setOpen(false);
      setQuery("");
    }
  }, [isDisabled]);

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
    if (isDisabled) return;
    setOpen(true);
    setActiveIndex(initialActiveIndex(flat, currentValues, edge));
  };

  const choose = (option: CapySelectOption<T>) => {
    if (option.disabled) return;
    const next = toggleValue(current, option.value, isMulti);
    if (!isMulti && next === current) {
      closeMenu();
      return;
    }
    commit(next);
    if (isMulti) {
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
    commit(isMulti ? [] : null);
    setQuery("");
    focusControl();
  };

  // Menú portaleado (fixed, coordenadas de viewport): se mide al abrir y en cada scroll (capture: scrollers
  // anidados) / resize. Se da vuelta hacia arriba si abajo no entra.
  useLayoutEffect(() => {
    if (!showMenu) return;
    const update = () => {
      const wrap = wrapRef.current;
      if (!wrap) return;
      setMenuPos(
        placeMenu(
          wrap.getBoundingClientRect(),
          menuRef.current?.offsetHeight ?? 0,
          window.innerHeight,
          MENU_GAP
        )
      );
    };
    update();
    return onViewportChange(update);
  }, [showMenu, flat.length, message]);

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
    if (isDisabled) return;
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
    if (isDisabled) return;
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
        } else if (!isSearchable) {
          event.preventDefault();
          openMenu();
        }
        break;
      }
      case " ": {
        // En el select sin búsqueda la barra espaciadora abre / elige (en el buscador es un carácter más).
        if (isSearchable) break;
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
        if (isMulti && query === "" && currentValues.length > 0) {
          event.preventDefault();
          removeValue(currentValues[currentValues.length - 1]!);
        }
        break;
      }
      default: {
        if (!isSearchable && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          event.preventDefault();
          handleTypeahead(event.key);
        }
      }
    }
  };

  const handleBlur = () => {
    if (open) closeMenu();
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
      labelable: isSearchable,
      ariaLabel
    }),
    "aria-haspopup": "listbox" as const,
    "aria-expanded": showMenu,
    "aria-controls": showMenu ? listboxId : undefined,
    "aria-activedescendant": showMenu && active >= 0 ? optionId(active) : undefined,
    "aria-label": ariaLabel,
    "aria-disabled": isDisabled || undefined,
    "aria-busy": isLoading || undefined
  };

  const placeholderNode = !hasValue && !showQuery && (
    <span className="capysel__placeholder" aria-hidden="true">
      {placeholder}
    </span>
  );

  return (
    <div
      ref={wrapRef}
      className={selectClasses({ size, open: showMenu, disabled: isDisabled, multi: isMulti, className })}
      onMouseDown={handleWrapMouseDown}
    >
      <div className="capysel__values">
        {isMulti &&
          selected.map((opt) => (
            <span key={opt.value} className="capysel__chip">
              <span className="capysel__chip-label">{opt.label}</span>
              <button
                type="button"
                tabIndex={-1}
                data-capysel-action
                className="capysel__chip-x"
                aria-label={`${tx.remove} ${opt.label}`}
                disabled={isDisabled}
                onClick={() => removeValue(opt.value)}
              >
                <X size={12} strokeWidth={2.6} aria-hidden="true" />
              </button>
            </span>
          ))}

        {isSearchable ? (
          <div className="capysel__inputwrap">
            {!isMulti && hasValue && !showQuery && (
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
              disabled={isDisabled}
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
            tabIndex={isDisabled ? -1 : 0}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
          >
            {!isMulti && hasValue && (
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

      {isLoading && <span className="capysel__spinner capy-spinner capy-spinner--sm" aria-hidden="true" />}
      {isClearable && hasValue && !isDisabled && (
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
        (isMulti ? (
          currentValues.map((v) => <input key={v} type="hidden" name={name} value={v} />)
        ) : (
          <input type="hidden" name={name} value={(current as string | null) ?? ""} />
        ))}

      {menuRoot &&
        createPortal(
          // mousedown prevenido: elegir una opción nunca le saca el foco al control antes del click.
          <div
            ref={menuRef}
            className={`capysel__menu capysel__menu--${menuPos.placement}${group ? " capysel__menu--hug" : ""}`}
            style={{ top: menuPos.top, left: menuPos.left, width: menuPos.width }}
            onMouseDown={(event) => event.preventDefault()}
          >
            <ul
              id={listboxId}
              role="listbox"
              aria-multiselectable={isMulti || undefined}
              aria-label={ariaLabel}
              className="capysel__list"
              hidden={flat.length === 0 || isLoading}
            >
              {!isLoading &&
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

export default CapySelect;
