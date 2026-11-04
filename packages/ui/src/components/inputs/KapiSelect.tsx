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
import { resolveKapiRoot } from "../../hooks/kapiRoot";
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
  type KapiSelectEntry,
  type KapiSelectGroup,
  type KapiSelectOption,
  type KapiSelectValue,
  type IndexedOption,
  SELECT_MENU_PLACEMENT
} from "./selectLogic";
import {
  createLoadSequencer,
  isCreateRow,
  menuItems,
  mergeKnownOptions,
  selectedFromKnown,
  withCreated,
  type KapiKnownOptions
} from "./asyncSelectLogic";
import { useKapiField } from "./KapiField";
import { assignRef, fieldControlProps, focusLeaves } from "./fieldLogic";
import "./KapiSelect.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import { useKapiInputGroup } from "./KapiInputGroup";
import { resolveGroupSize, selectControlId } from "./inputGroupLogic";
import { usePlacement } from "../../hooks/usePlacement";
import { useRangeSelect } from "../../hooks/useRangeSelect";
import type { KapiLabelsOverride } from "../labelsLogic";

export type { KapiSelectEntry, KapiSelectGroup, KapiSelectOption };

export type KapiSelectSize = "sm" | "md" | "lg";

/** Modo simple (default): el valor es un `string` o `null` (vacío). */
export type KapiSelectSingleProps<V extends string = string> = {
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
export type KapiSelectMultiProps<V extends string = string> = {
  multiple: true;
  /** Controlado. */
  value?: V[];
  /** No controlado: valor inicial. */
  defaultValue?: V[];
  /** Recibe la selección completa. */
  onChange?: (value: V[]) => void;
};

/**
 * Props de `KapiSelect`. El tipo de `value` / `onChange` depende de `multiple`. `T` tipa
 * `option.data`; `V` permite estrechar el valor a una unión literal (se infiere de `value`/`onChange`).
 */
export type KapiSelectProps<T = unknown, V extends string = string> = KapiSelectBaseProps<T> &
  (KapiSelectSingleProps<V> | KapiSelectMultiProps<V>);

/** Props comunes a ambos modos. */
export interface KapiSelectBaseProps<T = unknown> {
  /** Opciones (`{ value, label }`) o grupos (`{ label, options }`). Con `loadOptions`, lista inicial para la búsqueda vacía. */
  options?: KapiSelectEntry<T>[];
  /** Carga async de opciones según lo tipeado (reemplaza al filtro local); se aborta con `signal` si queda vieja. */
  loadOptions?: (query: string, context: { signal: AbortSignal }) => Promise<KapiSelectEntry<T>[]>;
  /** Espera tras la última tecla antes de llamar a `loadOptions`, en ms. @default 300 */
  loadDelay?: number;
  /**
   * Cambiar este valor tira el resultado cacheado y vuelve a pedir. Es la única forma de refrescar
   * lo que cargó `loadOptions`, porque ese estado vive adentro del componente y el consumidor no
   * lo puede alcanzar. Los datos que el consumidor YA tiene (filas, opciones estáticas) se
   * refrescan pasando props nuevas: para eso no hace falta esto.
   */
  reloadKey?: unknown;
  /** Ofrece "Crear “texto”" si ninguna opción coincide exacto; si devuelve una opción, se elige. Una promesa debe terminar (resolver o rechazar): mientras está pendiente no se puede crear otra. */
  onCreate?: (text: string) => KapiSelectOption<T> | void | Promise<KapiSelectOption<T> | void>;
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
  size?: KapiSelectSize;
  /** Contenido rico de cada opción en el menú (ícono, título, sub-label). */
  renderOption?: (opt: KapiSelectOption<T>) => ReactNode;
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
  /** Nombre accesible cuando no hay `<label>` asociado (o `KapiField`). */
  "aria-label"?: string;
  /** Textos fijos (limpiar, quitar chip, placeholder y estados del menú). */
  labels?: KapiLabelsOverride<KapiSelectLabels> | undefined;
  /** Ref al elemento enfocable (el input si hay búsqueda; el combobox si no). */
  ref?: Ref<HTMLElement>;
  /** Se dispara cuando el foco sale del control (moverse dentro de él o de su menú no cuenta). */
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
}

/** Separación entre el control y su menú, en px. */
const MENU_GAP = 6;
/** Ventana para acumular teclas del typeahead, en ms. */
const TYPEAHEAD_MS = 500;
/** `options` omitido: referencia estable (no invalida los memos en cada render). */
const NO_OPTIONS: never[] = [];

/** Texto de la fila "Crear …" ("Crear “Medicina”"). */
const createRowLabel = (prefix: string, text: string) => `${prefix} “${text.trim()}”`;

/** Resultado de la última carga async: para qué búsqueda y si falló. */
type AsyncResult<T> = { query: string; entries: KapiSelectEntry<T>[]; error: boolean };

/** Clases del contenedor. Pura y exportada para testear. */
export const selectClasses = ({
  size = "md",
  open,
  disabled,
  multi,
  className
}: {
  size?: KapiSelectSize | undefined;
  open?: boolean | undefined;
  disabled?: boolean | undefined;
  multi?: boolean | undefined;
  className?: string | undefined;
}): string =>
  [
    "kapisel",
    `kapisel--${size}`,
    open && "kapisel--open",
    disabled && "kapisel--disabled",
    multi && "kapisel--multi",
    className
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Select: combobox ARIA nativo (sin dependencias). Menú portaleado a `.kapi`
 * (escapa tablas/overflow), búsqueda sin acentos, teclado completo, grupos y múltiple con chips.
 */
export type KapiSelectLabels = {
  /** Botón que vacía la selección. */
  clear: string;
  /** Prefijo del quitar de cada chip en modo múltiple ("Quitar Medicina"). */
  remove: string;
  placeholder: string;
  noOptions: string;
  loading: string;
  /** Mensaje cuando `loadOptions` falla. */
  loadError: string;
  /** Mensaje cuando la promesa de `onCreate` se rechaza (lo tipeado se conserva para reintentar). */
  createError: string;
  /** Prefijo de la opción que crea un valor nuevo ("Crear “Medicina”"). */
  create: string;
};

export const DEFAULT_SELECT_LABELS: KapiSelectLabels = {
  clear: "Limpiar selección",
  remove: "Quitar",
  placeholder: "Seleccionar…",
  noOptions: "Sin opciones",
  loading: "Cargando…",
  loadError: "No se pudieron cargar las opciones",
  createError: "No se pudo crear la opción",
  create: "Crear"
};

/** Select: búsqueda, grupos, modo múltiple con chips, teclado y typeahead de WAI-ARIA. */
export const KapiSelect = <T = unknown, V extends string = string>(props: KapiSelectProps<T, V>) => {
  const {
    options = NO_OPTIONS as KapiSelectEntry<T>[],
    loadOptions,
    loadDelay = 300,
    reloadKey,
    onCreate,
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
  const onChange = props.onChange as ((value: KapiSelectValue) => void) | undefined;
  const tx = useLabels("select", DEFAULT_SELECT_LABELS, labels);
  const placeholder = placeholderProp ?? tx.placeholder;
  const noOptionsMessage = noOptionsProp ?? tx.noOptions;
  const loadingMessage = loadingProp ?? tx.loading;
  // Dentro de un `KapiInputGroup` sin tamaño propio, toma el del grupo.
  const group = useKapiInputGroup();
  const size = resolveGroupSize(sizeProp, group?.size) ?? "md";

  const field = useKapiField();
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
  const [innerValue, setInnerValue] = useState<KapiSelectValue>(() => normalizeValue(defaultValue, multiple));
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

  const isAsync = loadOptions !== undefined;
  const trimmed = query.trim();
  const showMenu = open && !disabled;

  // Caché de opciones conocidas (options, cargadas y creadas): el label del valor sobrevive aunque la
  // opción ya no esté en la lista. Solo en modo async / creatable; el select común resuelve desde `options`.
  // `options` entra por un solo camino: al cambiar de referencia se suma durante el render (patrón de estado
  // derivado de React), así el primer render ya tiene sus labels y no hace falta un efecto.
  const tracksKnown = isAsync || onCreate !== undefined;
  const [cache, setCache] = useState<KapiKnownOptions<T>>(() =>
    tracksKnown ? mergeKnownOptions(new Map(), options) : new Map()
  );
  const [seenOptions, setSeenOptions] = useState(options);
  if (tracksKnown && seenOptions !== options) {
    setSeenOptions(options);
    setCache((prev) => mergeKnownOptions(prev, options));
  }

  // Async: búsqueda vacía con `options` → se muestran tal cual; si no, se carga (con debounce).
  // Los resultados quedan asociados a su búsqueda: una nueva identidad de `loadOptions` no los invalida
  // (con funciones inline recargaría en cada render). Un error se descarta al cerrar el menú.
  const needsLoad = isAsync && (trimmed !== "" || options.length === 0);
  const [sequencer] = useState(createLoadSequencer);
  const [asyncResult, setAsyncResult] = useState<AsyncResult<T> | null>(null);
  /* Un `reloadKey` nuevo invalida lo cargado: el efecto de abajo ve que no hay resultado para la
     consulta actual y vuelve a pedir. En el primer render no hay nada que tirar. */
  const lastReload = useRef(reloadKey);
  useEffect(() => {
    if (Object.is(lastReload.current, reloadKey)) return;
    lastReload.current = reloadKey;
    sequencer.cancel();
    setAsyncResult(null);
  }, [reloadKey, sequencer]);
  const hasResult = asyncResult?.query === trimmed;
  const asyncLoading = needsLoad && showMenu && !hasResult;
  const loadError = needsLoad && hasResult && asyncResult.error;
  const isLoading = loading || asyncLoading;

  // onCreate async en curso (bloquea reentradas) y error del último intento.
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);
  const [createFailed, setCreateFailed] = useState(false);
  const busy = isLoading || creating;

  const selected = useMemo(
    () => (tracksKnown ? selectedFromKnown(cache, current) : selectedOptions(options, current)),
    [tracksKnown, cache, options, current]
  );
  const filtered = useMemo(() => {
    if (needsLoad) return hasResult ? asyncResult.entries : [];
    if (isAsync) return options;
    return searchable ? filterOptions(options, query) : options;
  }, [needsLoad, hasResult, asyncResult, isAsync, options, searchable, query]);
  // Permiso de crear sin contar la carga async (que depende de la búsqueda); la lista lo combina con ella.
  const createAllowed = onCreate !== undefined && searchable && !loading && !creating;
  const flat = useMemo(
    () => menuItems(filtered, query, createAllowed && !asyncLoading, createRowLabel(tx.create, query)),
    [filtered, query, createAllowed, asyncLoading, tx.create]
  );
  const rows = useMemo(() => indexEntries(filtered), [filtered]);
  const createRow = flat.length > 0 && isCreateRow(flat[flat.length - 1]!) ? flat[flat.length - 1]! : null;
  const active = activeIndex >= 0 && activeIndex < flat.length ? activeIndex : -1;

  const hasValue = selected.length > 0;
  const showQuery = searchable && query !== "";
  const message = isLoading
    ? loadingMessage
    : createFailed
      ? tx.createError
      : loadError
        ? tx.loadError
        : flat.length === 0
          ? noOptionsMessage
          : null;

  // Últimos valores para callbacks async, sin re-disparar efectos cuando el padre pasa funciones inline.
  const loadRef = useRef(loadOptions);
  const latest = useRef({ current, query, createAllowed, createPrefix: tx.create });
  useEffect(() => {
    loadRef.current = loadOptions;
    latest.current = { current, query, createAllowed, createPrefix: tx.create };
  });

  // Async: carga con debounce; solo el último pedido escribe (los anteriores se abortan al empezar otro).
  useEffect(() => {
    if (!needsLoad || !showMenu || hasResult) return;
    const timer = setTimeout(() => {
      const load = loadRef.current;
      if (!load) return;
      const request = sequencer.start();
      let pending: Promise<KapiSelectEntry<T>[]>;
      try {
        pending = load(trimmed, { signal: request.signal });
      } catch (error) {
        // Un throw sincrónico se trata como un rechazo (si no, escaparía del timer).
        pending = Promise.reject(error);
      }
      pending.then(
        (entries) => {
          if (!request.isCurrent()) return;
          setCache((prev) => mergeKnownOptions(prev, entries));
          setAsyncResult({ query: trimmed, entries, error: false });
          // Misma regla que el render: sin coincidencias, la activa es "Crear …".
          const { createAllowed: allowed, createPrefix } = latest.current;
          const items = menuItems(entries, trimmed, allowed, createRowLabel(createPrefix, trimmed));
          setActiveIndex(nextActiveIndex(-1, "first", items));
        },
        () => {
          if (request.isCurrent()) setAsyncResult({ query: trimmed, entries: [], error: true });
        }
      );
    }, loadDelay);
    return () => clearTimeout(timer);
  }, [needsLoad, showMenu, hasResult, trimmed, loadDelay, sequencer]);

  // Al cerrar o desmontar se aborta el pedido en curso; al cerrar se olvidan los errores (reabrir reintenta).
  useEffect(() => {
    if (!showMenu) {
      sequencer.cancel();
      setAsyncResult((prev) => (prev?.error ? null : prev));
      setCreateFailed(false);
    }
    return () => sequencer.cancel();
  }, [showMenu, sequencer]);

  const focusControl = () => (searchable ? inputRef.current : comboRef.current)?.focus();

  useEffect(
    () => () => {
      clearTimeout(typeahead.current.timer);
    },
    []
  );

  const optionRange = useRangeSelect<string>();

  // Si se deshabilita con el menú abierto, se cierra.
  useEffect(() => {
    if (disabled) {
      setOpen(false);
      setQuery("");
    }
  }, [disabled]);

  const commit = useCallback(
    (next: KapiSelectValue) => {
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

  // Tras elegir: simple cierra; múltiple sigue abierto con la búsqueda limpia para elegir otra.
  const afterPick = (optionValue: string | null) => {
    if (multiple) {
      setQuery("");
      setActiveIndex(
        optionValue === null ? -1 : initialActiveIndex(flattenOptions(options), [optionValue], "selected")
      );
      inputRef.current?.focus();
    } else {
      closeMenu();
    }
  };

  const create = (text: string) => {
    if (creatingRef.current) return;
    const finish = (created: KapiSelectOption<T> | void) => {
      if (created) {
        setCache((prev) => mergeKnownOptions(prev, [created]));
        commit(withCreated(latest.current.current, created.value, multiple));
      }
      // Si mientras tanto se siguió tipeando, se conserva lo nuevo (y el menú abierto).
      if (latest.current.query.trim() === text) afterPick(created ? created.value : null);
    };
    setCreateFailed(false);
    const result = onCreate?.(text);
    if (!(result instanceof Promise)) {
      finish(result);
      return;
    }
    creatingRef.current = true;
    setCreating(true);
    const done = () => {
      creatingRef.current = false;
      setCreating(false);
    };
    result.then(
      (created) => {
        done();
        finish(created);
      },
      (reason: unknown) => {
        done();
        setCreateFailed(true);
        // Se muestra `createError`; el motivo va a la consola para que la falla siga siendo observable.
        console.error(reason);
      }
    );
  };

  /** Con `multiple`, Shift + click marca o desmarca el tramo desde la última opción alternada. */
  const choose = (option: KapiSelectOption<T>, shift = false) => {
    if (option.disabled) return;
    if (isCreateRow(option)) {
      create(trimmed);
      return;
    }
    if (multiple) {
      const values = normalizeValue(current, true) as string[];
      const options = flat.filter((o) => !isCreateRow(o));
      const ids = options.map((o) => o.value);
      const on = optionRange.toggle({
        selected: new Set(values),
        ids,
        target: option.value,
        shift,
        isSelectable: (id) => options.some((o) => o.value === id && !o.disabled)
      });
      // El valor conserva el orden de selección: las que siguen quedan donde estaban, las nuevas al final.
      commit([...values.filter((v) => on.has(v)), ...ids.filter((v) => on.has(v) && !values.includes(v))]);
      afterPick(option.value);
      return;
    }
    const next = toggleValue(current, option.value, multiple);
    if (!multiple && next === current) {
      closeMenu();
      return;
    }
    commit(next);
    afterPick(option.value);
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
    const el = menuRef.current?.querySelector<HTMLElement>(`[data-kapisel-index="${active}"]`);
    if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "nearest" });
  }, [showMenu, active]);

  const handleWrapMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    const target = event.target as HTMLElement;
    // El menú está portaleado pero sus eventos de React burbujean hasta acá: un mousedown en una
    // opción no debe cerrar el menú antes de su click (si no, elegir con el mouse no hace nada).
    if (menuRef.current?.contains(target)) return;
    // Los botones internos (quitar chip, limpiar) resuelven en su click; acá solo evitamos perder foco.
    if (target.closest("[data-kapisel-action]")) {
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
    setCreateFailed(false);
    // Async: la lista llega con la carga (que fija la activa). Sync: misma regla que el render (`menuItems`),
    // así sin coincidencias la activa es "Crear …".
    setActiveIndex(
      isAsync
        ? -1
        : nextActiveIndex(
            -1,
            "first",
            menuItems(filterOptions(options, text), text, createAllowed, createRowLabel(tx.create, text))
          )
    );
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

  const menuRoot = showMenu ? resolveKapiRoot(wrapRef.current) : null;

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
        data-kapisel-index={index}
        className={[
          "kapisel__opt",
          isActive && "kapisel__opt--active",
          isSelected && "kapisel__opt--selected",
          option === createRow && "kapisel__opt--create",
          option.disabled && "kapisel__opt--disabled"
        ]
          .filter(Boolean)
          .join(" ")}
        onMouseMove={() => {
          if (!option.disabled && !isActive) setActiveIndex(index);
        }}
        onClick={(event) => choose(option, event.shiftKey)}
      >
        <span className="kapisel__opt-body">
          {renderOption && option !== createRow ? renderOption(option) : option.label}
        </span>
        {isSelected && <Check className="kapisel__check" size={15} strokeWidth={2.4} aria-hidden="true" />}
      </li>
    );
  };

  // Comunes al elemento que lleva role="combobox" (el input si hay búsqueda; el div si no).
  const comboAria = {
    role: "combobox" as const,
    // id, ayuda, invalid y required del `KapiField` que lo envuelve; sin campo, solo lo propio.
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
    "aria-busy": busy || undefined
  };

  const placeholderNode = !hasValue && !showQuery && (
    <span className="kapisel__placeholder" aria-hidden="true">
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
      <div className="kapisel__values">
        {multiple &&
          selected.map((opt) => (
            <span key={opt.value} className="kapisel__chip">
              <span className="kapisel__chip-label">{opt.label}</span>
              <button
                type="button"
                tabIndex={-1}
                data-kapisel-action
                className="kapisel__chip-x"
                aria-label={`${tx.remove} ${opt.label}`}
                disabled={disabled}
                onClick={() => removeValue(opt.value)}
              >
                <X size={12} strokeWidth={2.6} aria-hidden="true" />
              </button>
            </span>
          ))}

        {searchable ? (
          <div className="kapisel__inputwrap">
            {!multiple && hasValue && !showQuery && (
              <span className="kapisel__single" aria-hidden="true">
                {selected[0]?.label}
              </span>
            )}
            {placeholderNode}
            <input
              {...comboAria}
              ref={setInputRef}
              type="text"
              className="kapisel__input"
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
            className="kapisel__combo"
            tabIndex={disabled ? -1 : 0}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
          >
            {!multiple && hasValue && (
              <span className="kapisel__single" aria-hidden="true">
                {selected[0]?.label}
              </span>
            )}
            {placeholderNode}
          </div>
        )}
      </div>

      {/* Valor para lectores de pantalla (el visible es aria-hidden). */}
      <span id={valueTextId} className="kapisel__sr">
        {displayLabel(selected, placeholder)}
      </span>

      {busy && <span className="kapisel__spinner kapi-spinner kapi-spinner--sm" aria-hidden="true" />}
      {clearable && hasValue && !disabled && (
        <button
          type="button"
          tabIndex={-1}
          data-kapisel-action
          className="kapisel__clear"
          aria-label={tx.clear}
          onClick={clearAll}
        >
          <X size={15} strokeWidth={2.4} aria-hidden="true" />
        </button>
      )}
      <span className="kapisel__caret" aria-hidden="true">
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
            className={`kapisel__menu kapisel__menu--${menuPlace?.side === "top" ? "top" : "bottom"}${group ? " kapisel__menu--hug" : ""}`}
            style={menuStyle}
            onMouseDown={(event) => event.preventDefault()}
          >
            <ul
              id={listboxId}
              role="listbox"
              aria-multiselectable={multiple || undefined}
              aria-label={ariaLabel}
              className="kapisel__list"
              hidden={flat.length === 0 || isLoading}
            >
              {!isLoading &&
                rows.map((row) =>
                  row.kind === "option" ? (
                    renderItem(row.item)
                  ) : (
                    <li key={row.key} role="presentation" className="kapisel__group">
                      <div className="kapisel__group-label" aria-hidden="true">
                        {row.label}
                      </div>
                      <ul role="group" aria-label={row.label} className="kapisel__group-list">
                        {row.items.map(renderItem)}
                      </ul>
                    </li>
                  )
                )}
              {createRow && renderItem({ option: createRow, index: flat.length - 1 })}
            </ul>
            {message && (
              <div className="kapisel__status" role="status" aria-live="polite">
                {message}
              </div>
            )}
          </div>,
          menuRoot
        )}
    </div>
  );
};
