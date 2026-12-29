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
import { ChevronDown, X } from "lucide-react";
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
  resolveVirtualMenu,
  toggleValue,
  type KapiSelectEntry,
  type KapiSelectGroup,
  type KapiSelectOption,
  type KapiSelectPrimitive,
  type KapiSelectValue,
  type KapiSelectValueInput,
  SELECT_MENU_PLACEMENT,
  selectValueKey,
  resolveChipLabel,
  toOptionList,
  withSelectedOptions,
  withUnknownValues
} from "./selectLogic";
import { isCreateRow, menuItems, withCreated } from "./asyncSelectLogic";
import { useOwnField } from "./ownField";
import {
  assignRef,
  fieldControlProps,
  focusLeaves,
  resolveReadOnly,
  type KapiFieldHelpPosition
} from "./fieldLogic";
import "./filterChip.css";
import "./KapiSelect.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import { useKapiInputGroup } from "./KapiInputGroup";
import { resolveGroupSize, selectControlId } from "./inputGroupLogic";
import { usePlacement } from "../../hooks/usePlacement";
import { useControllableState } from "../../hooks/useControllableState";
import { useDuplicateValueWarning, useMutedControlWarning } from "./misuseWarnings";
import { useFormReset } from "../../hooks/useFormReset";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useOutsidePress } from "../../hooks/useOutsidePress";
import { useTypeahead } from "../../hooks/useTypeahead";
import { TYPEAHEAD_MS } from "../overlays/menuKeyboardLogic";
import { selectKeyAction } from "./selectKeyLogic";
import { useSelectSource } from "./useSelectSource";
import { useSelectCreate } from "./useSelectCreate";
import { KapiSelectMenu } from "./KapiSelectMenu";
import { useRangeSelect } from "../../hooks/useRangeSelect";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { SELECT_SLOTS } from "./selectSlots";
import { filterChipClasses } from "./filterChipLogic";
import { controlSizeName, withControlSize, type KapiControlSize, type KapiSize } from "../scaleLogic";

/** El valor entero como `title`, para cuando la elipsis lo corta (sólo si es texto o número). */
const textTitle = (node: ReactNode): string | undefined =>
  typeof node === "string" ? node : typeof node === "number" ? String(node) : undefined;

export type { KapiSelectEntry, KapiSelectGroup, KapiSelectOption, KapiSelectPrimitive };

/** Lo que muestra un valor cuya opción todavía no se resolvió: neutro, nunca el valor (un id). */
const UNRESOLVED_LABEL = "…";

/** Un paso de la escala compartida (`xs` … `xl`) o el alto en px. */
export type KapiSelectSize = KapiControlSize;

/** Partes de `KapiSelect` que acepta `classNames` (el disparador y el menú). */
export type KapiSelectClassNames = KapiClassNames<"select">;

/** Cara del disparador: `field` (campo de formulario) o `chip` (chip compacto de una fila de filtros). */
export type KapiSelectVariant = "field" | "chip";

/** Modo simple (default): el valor es el de una opción o `null` (vacío). */
export type KapiSelectSingleProps<V extends KapiSelectPrimitive = string> = {
  /** Modo simple (`false` u omitido): un solo valor. */
  multiple?: false | undefined;
  /** Controlado. `null` = sin selección. */
  value?: V | null | undefined;
  /** No controlado: valor inicial. */
  defaultValue?: V | null | undefined;
  /** Recibe el valor elegido, o `null` al limpiar (o al elegir la opción de `allOption`). */
  onChange?: ((value: V | null) => void) | undefined;
  /**
   * Agrega primero en el menú una opción "todas" que equivale a `null` (sin filtro): con `value` nulo
   * el control la muestra en lugar del `placeholder`, y elegirla llama a `onChange(null)`. `true` usa
   * el texto `labels.all` ("Todas"); un string lo reemplaza ("Todos los estados"). A diferencia de
   * `clearable` (que borra hasta el placeholder), "todas" es una opción más, elegible con el teclado.
   * Con `loadOptions` va al principio de `options` (la lista de la búsqueda vacía).
   */
  allOption?: boolean | string | undefined;
};

/** Modo múltiple: el valor es siempre un arreglo (vacío = sin selección). */
export type KapiSelectMultiProps<V extends KapiSelectPrimitive = string> = {
  multiple: true;
  /** Controlado. */
  value?: readonly V[] | undefined;
  /** No controlado: valor inicial. */
  defaultValue?: readonly V[] | undefined;
  /** Recibe la selección completa. */
  onChange?: ((value: V[]) => void) | undefined;
  /** No aplica con `multiple`: la selección vacía ya significa "todas". */
  allOption?: undefined;
};

/**
 * Props de `KapiSelect` con valores de texto. El tipo de `value` / `onChange` depende de `multiple`. `T`
 * tipa `option.data`; `V` permite estrechar el valor a una unión literal (se infiere de `value`/`onChange`).
 */
export type KapiSelectProps<T = unknown, V extends string = string> = KapiSelectBaseProps<T> &
  (KapiSelectSingleProps<V> | KapiSelectMultiProps<V>);

/**
 * Las mismas props para otro tipo de valor: `KapiSelectPropsOf<number>`. Es para tipar un envoltorio de la
 * app; al usar `KapiSelect` el tipo se infiere. Todas las opciones de un select son del mismo tipo.
 */
export type KapiSelectPropsOf<V extends KapiSelectPrimitive, T = unknown> = KapiSelectBaseProps<T, V> &
  (KapiSelectSingleProps<V> | KapiSelectMultiProps<V>);

/** Props comunes a ambos modos. */
export interface KapiSelectBaseProps<T = unknown, V extends KapiSelectPrimitive = string> {
  /** Opciones (`{ value, label }`) o grupos (`{ label, options }`). Con `loadOptions`, lista inicial para la búsqueda vacía. */
  options?: readonly KapiSelectEntry<T, V>[] | undefined;
  /**
   * Búsqueda remota: carga las opciones según lo tipeado (reemplaza al filtro local), tras `loadDelay`
   * ms sin teclas; se aborta con `signal` si queda vieja. Sin `options`, la búsqueda vacía también se
   * pide al abrir; si no trae nada, el menú muestra `labels.searchPrompt`.
   */
  loadOptions?:
    | ((query: string, context: { signal: AbortSignal }) => Promise<readonly KapiSelectEntry<T, V>[]>)
    | undefined;
  /** Espera tras la última tecla antes de llamar a `loadOptions`, en ms. @default 300 */
  loadDelay?: number | undefined;
  /**
   * Cambiar este valor tira el resultado cacheado y vuelve a pedir. Es la única forma de refrescar
   * lo que cargó `loadOptions`, porque ese estado vive adentro del componente y el consumidor no
   * lo puede alcanzar. Los datos que el consumidor YA tiene (filas, opciones estáticas) se
   * refrescan pasando props nuevas: para eso no hace falta esto.
   */
  reloadKey?: unknown;
  /**
   * La opción del valor actual cuando no está entre las opciones: el valor ya guardado de un
   * registro que la primera página del servidor no trae. El control muestra su `label` (y no «…»),
   * sigue elegida mientras la lista cambia con cada búsqueda y no ocupa el lugar de la lista: con
   * `loadOptions` la búsqueda vacía se sigue pidiendo. Con `multiple`, un arreglo. Una opción de la
   * lista con el mismo valor gana, y una que no es parte del valor se ignora.
   */
  selectedOption?: KapiSelectOption<T, V> | readonly KapiSelectOption<T, V>[] | null | undefined;
  /** Ofrece "Crear “texto”" si ninguna opción coincide exacto; si devuelve una opción, se elige. Una promesa debe terminar (resolver o rechazar): mientras está pendiente no se puede crear otra. */
  onCreate?:
    ((text: string) => KapiSelectOption<T, V> | void | Promise<KapiSelectOption<T, V> | void>) | undefined;
  /** Filtrar tipeando, también en el chip. `false` lo deja sin búsqueda. @default true */
  searchable?: boolean | undefined;
  /**
   * Muestra el botón de limpiar cuando hay valor (vuelve a `null` o `[]`). En un select simple, con el
   * control enfocado y la búsqueda vacía, Backspace o Delete también limpian.
   */
  clearable?: boolean | undefined;
  /**
   * Select simple: volver a elegir la opción ya elegida la deselecciona (`onChange(null)`), con el
   * mouse o con Enter. Sin la prop, elegirla de nuevo sólo cierra el menú. Se ignora con `multiple`
   * (ahí elegir de nuevo siempre la quita).
   * @default false
   */
  allowDeselect?: boolean | undefined;
  /** Deshabilita el control. */
  disabled?: boolean | undefined;
  /** Marca el control inválido (`aria-invalid`). Sin la prop, lo toma del `KapiField`. */
  invalid?: boolean | undefined;
  /** Marca el control obligatorio (`aria-required`). Sin la prop, lo toma del `KapiField`. */
  required?: boolean | undefined;
  /**
   * Solo lectura: se enfoca y su valor se lee y se copia, pero no abre el menú ni cambia (`aria-readonly`).
   * Sin la prop, lo toma del `KapiField`.
   */
  readOnly?: boolean | undefined;
  /** Estado de carga: spinner en el control y `loadingMessage` en el menú. */
  loading?: boolean | undefined;
  /** Gana sobre `labels.placeholder` ("Seleccionar…"). */
  placeholder?: string | undefined;
  /**
   * Escala compartida con inputs y botones (misma altura por token): `xs` · `sm` · `md` · `lg` · `xl`,
   * o el alto en px. Default `md`. Vale igual en `chip`.
   */
  size?: KapiSelectSize | undefined;
  /**
   * `chip` dibuja el disparador como el chip de filtro del sistema (`.kapi-filterchip`, la misma caja
   * que el modo chip de `KapiDatePicker`): una sola línea (con `multiple`, el primer valor y «+2»), ancho del contenido, con `icon` y `label` adentro y con
   * búsqueda como cualquier select (`searchable={false}` la saca). Reemplaza a `KapiDropdown`. @default "field"
   */
  variant?: KapiSelectVariant | undefined;
  /** Ícono a la izquierda del valor; sólo con `variant="chip"`. */
  icon?: ReactNode;
  /**
   * Etiqueta del campo: con `label` o `help` el select se envuelve en un `KapiField`, como `KapiInput`.
   * En modo chip el rótulo es `chipLabel`, no esta prop.
   */
  label?: ReactNode | undefined;
  /** Rótulo del chip ("Estado: Activo"); sólo con `variant="chip"`. También nombra al control si no hay `aria-label` ni un `KapiField` con `label`. */
  chipLabel?: string | undefined;
  /** Ayuda / mensaje de error bajo el control (envuelve el select en un `KapiField`). */
  help?: ReactNode | undefined;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Es lo que entregan las librerías de formularios: un mensaje, no un booleano.
   * Un error que React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid` y `status`.
   */
  error?: ReactNode | undefined;
  /** Clase del `KapiField` propio (con `label` o `help`). `className` va al select. */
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
  /**
   * Contenido rico de cada opción en el menú (ícono, título, sub-label). El segundo argumento trae el
   * estado de la opción (`selected`, `active`, `disabled`) y el texto buscado (`query`), como el
   * `renderOption` de `KapiAutocomplete`; la forma de un solo argumento sigue valiendo. Equivale al
   * `renderLabel` de `KapiTree`: el texto de la opción (`label`) sigue nombrándola y buscándola.
   */
  renderOption?: ((opt: KapiSelectOption<T, V>, context: KapiSelectRenderContext) => ReactNode) | undefined;
  /**
   * Contenido del disparador cerrado con valor, en lugar del texto de la opción (simple) o de los chips
   * (`multiple`). Recibe las opciones elegidas en orden; sin valor se ve el `placeholder` y no se llama.
   * El valor que oyen los lectores de pantalla sigue saliendo de los `label`.
   */
  renderValue?: ((selected: readonly KapiSelectOption<T, V>[]) => ReactNode) | undefined;
  /**
   * Menú virtual: sólo se dibujan las opciones a la vista (con alto medido por fila), para listas de miles.
   * Teclado, typeahead, grupos y selección no cambian; cada opción lleva `aria-setsize`/`aria-posinset`.
   * Sin la prop se activa solo cuando el menú tiene más de 200 opciones a la vista (la búsqueda que deja
   * menos vuelve a la lista completa); `false` lo apaga y `true` lo fuerza con cualquier cantidad. No se
   * activa solo donde no es equivalente a la lista completa: con `renderOption` (el alto de las filas no
   * se conoce de antemano) ni cuando el menú toma el ancho de sus opciones (`variant="chip"` o dentro de
   * un `KapiInputGroup`); ahí hay que pedirlo con `virtual`.
   * @default automático por encima de 200 opciones
   */
  virtual?: boolean | undefined;
  /** Texto del menú sin opciones. Gana sobre `labels.noOptions` ("Sin opciones"). */
  emptyMessage?: ReactNode | undefined;
  /** Texto del menú mientras carga. Gana sobre `labels.loading` ("Cargando…"). */
  loadingMessage?: ReactNode | undefined;
  /** Nombre del campo: con `name` el valor viaja en el `<form>` en inputs ocultos. */
  name?: string | undefined;
  /** `id` del control enfocable (no del envoltorio): `className`/`style` van al envoltorio. */
  id?: string | undefined;
  /** Clase del envoltorio. */
  className?: string | undefined;
  /**
   * Clases por parte: `classNames={{ tag: "mi-tag", menu: "mi-menu", option: "mi-opcion" }}`. Se suman
   * a las propias, sin reemplazarlas. Cubre el disparador (`root`, `icon`, `label`, `values`, `single`,
   * `placeholder`, `tag`, `tagLabel`, `tagRemove`, `input`, `combo`, `spinner`, `clear`, `caret`) y el
   * menú portaleado (`menu`, `list`, `group`, `groupLabel`, `option`, `check`, `status`). Cada parte
   * además lleva `data-slot="select-<parte>"`; el estado de una opción se alcanza con
   * `[data-slot="select-option"][aria-selected="true"]`.
   */
  classNames?: KapiSelectClassNames | undefined;
  /** Estilos en línea del envoltorio. */
  style?: CSSProperties | undefined;
  /** Nombre accesible cuando no hay `<label>` asociado (o `KapiField`). */
  "aria-label"?: string | undefined;
  /** Textos fijos (limpiar, quitar chip, placeholder y estados del menú). */
  labels?: KapiLabelsOverride<KapiSelectLabels> | undefined;
  /** Ref al elemento enfocable (el input si hay búsqueda; el combobox si no). */
  ref?: Ref<HTMLElement> | undefined;
  /** Se dispara cuando el foco sale del control (moverse dentro de él o de su menú no cuenta). */
  onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
}

/** Separación entre el control y su menú, en px. */
const MENU_GAP = 6;
/** Las props vistas por dentro: cualquier primitivo. `V` sólo tipa el borde. */
type KapiSelectInnerProps<T> = KapiSelectBaseProps<T, KapiSelectPrimitive> &
  Omit<KapiSelectSingleProps<KapiSelectPrimitive>, "multiple" | "value" | "defaultValue"> & {
    multiple?: boolean | undefined;
    value?: KapiSelectValueInput<KapiSelectPrimitive> | undefined;
    defaultValue?: KapiSelectValueInput<KapiSelectPrimitive> | undefined;
  };

/** `options` omitido: referencia estable (no invalida los memos en cada render). */
const NO_OPTIONS: never[] = [];

/**
 * Valor interno de la opción de `allOption`. Nunca sale del componente: al emitir y en el `<form>`
 * se traduce a `null` / vacío.
 */
const ALL_VALUE = "\u0000kapisel-all";

/** Texto de la fila "Crear …" ("Crear “Medicina”"). */
const createRowLabel = (prefix: string, text: string) => `${prefix} “${text.trim()}”`;

/** Clases del contenedor. Pura y exportada para testear. */
export const selectClasses = ({
  size = "md",
  open,
  disabled,
  readOnly,
  multi,
  chip,
  pending,
  invalid,
  className
}: {
  size?: KapiSelectSize | undefined;
  open?: boolean | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  multi?: boolean | undefined;
  chip?: boolean | undefined;
  /** Chip con un valor cuya opción todavía no llegó: reserva su techo para no saltar al llegar. */
  pending?: boolean | undefined;
  /** Pinta la caja en rojo, como ya hacían el input, el textarea y el stepper. */
  invalid?: boolean | undefined;
  className?: string | undefined;
}): string =>
  [
    // El chip toma la caja del chip de filtro (base en styles/kapi.css) en lugar de la del campo.
    ...(chip ? [filterChipClasses(size), "kapisel--chip"] : ["kapisel", `kapisel--${controlSizeName(size)}`]),
    open && "kapisel--open",
    disabled && "kapisel--disabled",
    readOnly && "kapisel--readonly",
    multi && "kapisel--multi",
    chip && pending && "kapisel--pending",
    invalid && "kapisel--err",
    className
  ]
    .filter(Boolean)
    .join(" ");

/**
 * Select: combobox ARIA nativo (sin dependencias). Menú portaleado a `.kapi`
 * (escapa tablas/overflow), búsqueda sin acentos, teclado completo, grupos y múltiple con chips.
 */
/** Estado de una opción que recibe `renderOption` como segundo argumento. */
export type KapiSelectRenderContext = {
  /** La opción está elegida. */
  selected: boolean;
  /** La opción es la activa del teclado o del puntero (`aria-activedescendant`). */
  active: boolean;
  /** La opción está deshabilitada. */
  disabled: boolean;
  /** Texto buscado en el control (vacío sin búsqueda). */
  query: string;
};

export type KapiSelectLabels = {
  /** Botón que vacía la selección. */
  clear: string;
  /** Prefijo del quitar de cada chip en modo múltiple ("Quitar Medicina"). */
  remove: string;
  placeholder: string;
  noOptions: string;
  loading: string;
  /** Menú de una búsqueda remota (`loadOptions`) que todavía no tiene texto ni opciones. */
  searchPrompt: string;
  /** Mensaje cuando `loadOptions` falla. */
  loadError: string;
  /** Mensaje cuando la promesa de `onCreate` se rechaza (lo tipeado se conserva para reintentar). */
  createError: string;
  /** Prefijo de la opción que crea un valor nuevo ("Crear “Medicina”"). */
  create: string;
  /** Opción de `allOption`, que equivale a sin filtro (`null`). */
  all: string;
};

export const DEFAULT_SELECT_LABELS: KapiSelectLabels = {
  clear: "Limpiar selección",
  remove: "Quitar",
  placeholder: "Seleccionar…",
  noOptions: "Sin opciones",
  loading: "Cargando…",
  searchPrompt: "Escribe para buscar",
  loadError: "No se pudieron cargar las opciones",
  createError: "No se pudo crear la opción",
  create: "Crear",
  all: "Todas"
};

/** Un select simple cuyas opciones son de tipo `K`. `defaultValue` no angosta a `V`: `1` no es sólo `1`. */
type SingleOf<T, K extends KapiSelectPrimitive, V extends K> = KapiSelectBaseProps<T, K> &
  Omit<KapiSelectSingleProps<V>, "defaultValue"> & { defaultValue?: K | null | undefined };
type MultiOf<T, K extends KapiSelectPrimitive, V extends K> = KapiSelectBaseProps<T, K> &
  Omit<KapiSelectMultiProps<V>, "defaultValue"> & { defaultValue?: readonly K[] | undefined };

/**
 * Una firma por tipo de valor, en orden. La primera es la de texto: ahí caen todos los usos sin números.
 * Separadas y no una sola con `V extends string | number | boolean` porque con el setter de un `useState`
 * TypeScript no infiere `V`, usa su límite, y ese límite tiene que ser el tipo de las opciones. La última
 * no es genérica porque es la que lee `ComponentProps`.
 */
export interface KapiSelectComponent {
  <T = unknown, V extends string = string>(props: KapiSelectProps<T, V>): ReactNode;
  <T = unknown, V extends number = number>(props: SingleOf<T, number, V> | MultiOf<T, number, V>): ReactNode;
  <T = unknown, V extends boolean = boolean>(
    props: SingleOf<T, boolean, V> | MultiOf<T, boolean, V>
  ): ReactNode;
  (props: KapiSelectProps): ReactNode;
}

// Adentro el valor es cualquier primitivo; las firmas sólo tipan el borde.
/** Select: búsqueda, grupos, modo múltiple con chips, teclado y typeahead de WAI-ARIA. */
export const KapiSelect = (<T,>(props: KapiSelectInnerProps<T>) => {
  const {
    options = NO_OPTIONS as KapiSelectEntry<T, KapiSelectPrimitive>[],
    loadOptions,
    loadDelay = 300,
    reloadKey,
    selectedOption,
    onCreate,
    value: valueProp,
    defaultValue,
    multiple = false,
    variant = "field",
    icon,
    label,
    chipLabel: chipLabelProp,
    help,
    error,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    clearable = false,
    allowDeselect = false,
    disabled = false,
    invalid,
    required,
    readOnly: readOnlyProp,
    loading = false,
    placeholder: placeholderProp,
    size: sizeProp,
    renderOption,
    renderValue,
    virtual: virtualProp,
    emptyMessage,
    loadingMessage: loadingProp,
    name,
    id,
    className,
    classNames,
    style,
    "aria-label": ariaLabelProp,
    labels,
    ref,
    onBlur
  } = props;
  const chip = variant === "chip";
  // El chip es un disparador de filtro: sin búsqueda salvo que se pida.
  const searchable = props.searchable ?? true;
  // La unión de props garantiza que el valor emitido coincide con el modo (normalizeValue).
  const onChange = props.onChange as ((value: KapiSelectValue<KapiSelectPrimitive>) => void) | undefined;
  const tx = useLabels("select", DEFAULT_SELECT_LABELS, labels);
  const placeholder = placeholderProp ?? tx.placeholder;
  // `allOption` sólo existe en el modo simple (la unión de props lo impide con `multiple`).
  const allOptionProp = multiple ? undefined : props.allOption;
  const withAll = allOptionProp !== undefined && allOptionProp !== false;
  const allLabel = typeof allOptionProp === "string" ? allOptionProp : tx.all;
  const allEntry = useMemo<KapiSelectOption<T, KapiSelectPrimitive>>(
    () => ({ value: ALL_VALUE, label: allLabel }),
    [allLabel]
  );
  // Con `loadOptions` y sin `options`, la búsqueda vacía carga: sumar "todas" ahí la cortaría.
  const sourceOptions = useMemo(
    () => (withAll && !(loadOptions && options.length === 0) ? [allEntry, ...options] : options),
    [withAll, loadOptions, options, allEntry]
  );
  const loadingMessage = loadingProp ?? tx.loading;
  // Dentro de un `KapiInputGroup` sin tamaño propio, toma el del grupo.
  const group = useKapiInputGroup();
  const size = resolveGroupSize(sizeProp, group?.size) ?? "md";

  const { chipLabel, fieldLabel } = resolveChipLabel({ chip, chipLabel: chipLabelProp, label });
  const own = useOwnField({
    id,
    label: fieldLabel,
    help,
    error,
    required,
    invalid,
    readOnly: readOnlyProp,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    takesError: "error" in props
  });
  const field = own.field;
  const readOnly = resolveReadOnly(readOnlyProp, field);
  // El borde rojo de la caja sale de la MISMA resolución que el `aria-invalid` del combobox.
  // OJO: acá NO hay una variable `status`; escribir `status === "err"` compila contra el
  // `window.status` global del DOM y es siempre falso. Pasó, y no lo avisó nadie más que el test.
  const esInvalido = invalid ?? field?.invalid ?? false;
  // Sin `aria-label` ni un rótulo de campo, el rótulo visible del chip nombra al control. Mira el
  // `labelId` y no si hay `KapiField`: un campo sin `label` (sólo ayuda o error) no nombra nada, y
  // el chip se quedaba sin nombre accesible.
  const ariaLabel = ariaLabelProp ?? (chip && field?.labelId === undefined ? chipLabel : undefined);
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

  const [rawValue, commitRaw, , resetRawValue] = useControllableState<
    KapiSelectValueInput<KapiSelectPrimitive>,
    KapiSelectValue<KapiSelectPrimitive>
  >(valueProp, () => normalizeValue(defaultValue, multiple), onChange);

  // Avisos de desarrollo: dos opciones con el mismo valor quedan las dos con `aria-selected`, y un
  // `value` sin `onChange` deja el select mudo. Ninguna de las dos decía nada hasta acá.
  const optionValues = useMemo(() => flattenOptions(options).map((o) => o.value), [options]);
  useDuplicateValueWarning("KapiSelect", optionValues);
  useMutedControlWarning("KapiSelect", {
    controlled: valueProp !== undefined,
    hasOnChange: Boolean(onChange),
    readOnly,
    disabled
  });
  // Con `allOption`, `null` se ve y se navega como la opción "todas"; elegirla emite `null`.
  const commit = (next: KapiSelectValue<KapiSelectPrimitive>) =>
    commitRaw(withAll && next === ALL_VALUE ? null : next);
  const normalized = normalizeValue(rawValue, multiple);
  const current = withAll && normalized === null ? ALL_VALUE : normalized;
  const isAll = current === ALL_VALUE;
  const currentValues = useMemo(
    () => normalizeValue(current, true) as readonly KapiSelectPrimitive[],
    [current]
  );

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapRef = useRef<HTMLDivElement>(null);
  const wrapWithReset = useMergedRefs<HTMLDivElement>(wrapRef, useFormReset(resetRawValue));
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
  const typeahead = useTypeahead(TYPEAHEAD_MS);
  // Conjunto de los valores elegidos, armado una vez por valor (no un `includes` por opción).
  const currentSet = useMemo(() => new Set(currentValues), [currentValues]);
  const optionRange = useRangeSelect<KapiSelectPrimitive>();

  const trimmed = query.trim();
  const showMenu = open && !disabled && !readOnly;

  const source = useSelectSource({
    options: sourceOptions,
    loadOptions,
    loadDelay,
    reloadKey,
    // The source remembers every option it has seen when the value can outlive the list: a created
    // option, or (with `selectedOption`) a list the app replaces on each remote search.
    creatable: onCreate !== undefined || selectedOption !== undefined,
    searchable,
    query,
    open: showMenu,
    current,
    // Misma regla que el render: sin coincidencias, la activa es "Crear …".
    onLoaded: (entries, loadedQuery) =>
      setActiveIndex(
        nextActiveIndex(
          -1,
          "first",
          menuItems(entries, loadedQuery, createAllowed, createRowLabel(tx.create, loadedQuery))
        )
      )
  });
  const { isAsync, filtered, asyncLoading, loadError } = source;
  // "Todas" se muestra aunque la lista cargada no la traiga (async).
  // Un valor sin opción conocida (async con valor precargado, opciones que todavía no llegaron) se
  // muestra tal cual: el formulario lo envía igual, así que el control no puede verse vacío. Con
  // `loading` se espera a las opciones, como antes.
  // `selectedOption` completa lo que ni la lista ni lo ya cargado conocen (el valor guardado de un
  // registro que la primera página no trae): desde acá es una opción resuelta más.
  const resolved = useMemo(
    () => withSelectedOptions(source.selected, current, toOptionList(selectedOption)),
    [source.selected, current, selectedOption]
  );
  const selected = useMemo(() => {
    if (isAll) return [allEntry];
    return loading ? resolved : withUnknownValues(resolved, current);
  }, [isAll, allEntry, resolved, loading, current]);

  const creator = useSelectCreate<T>({
    onCreate,
    open: showMenu,
    onSettled: (created, text) => {
      if (created) {
        source.remember([created]);
        commit(withCreated(current, created.value, multiple));
      }
      // Si mientras tanto se siguió tipeando, se conserva lo nuevo (y el menú abierto).
      if (query.trim() === text) afterPick(created ? created.value : null);
    }
  });

  const isLoading = loading || asyncLoading;
  const busy = isLoading || creator.creating;
  // Permiso de crear sin contar la carga async (que depende de la búsqueda); la lista lo combina con ella.
  const createAllowed = onCreate !== undefined && searchable && !loading && !creator.creating;
  const flat = useMemo(
    () => menuItems(filtered, query, createAllowed && !asyncLoading, createRowLabel(tx.create, query)),
    [filtered, query, createAllowed, asyncLoading, tx.create]
  );
  const rows = useMemo(() => indexEntries(filtered), [filtered]);
  const createRow = flat.length > 0 && isCreateRow(flat[flat.length - 1]!) ? flat[flat.length - 1]! : null;
  const active = activeIndex >= 0 && activeIndex < flat.length ? activeIndex : -1;

  const hasValue = selected.length > 0;
  // Un chip con un valor que todavía no tiene opción (las opciones llegan después) se dibuja con su
  // techo: con el valor crudo era angosto y al llegar el nombre crecía y corría a los de al lado.
  const pending = chip && !multiple && !isAll && resolved.length === 0 && currentValues.some((v) => v !== "");
  const showQuery = searchable && query !== "";
  // A remote search with no text and nothing to show is not «no options»: it has not been asked yet.
  const emptyText =
    emptyMessage ?? (isAsync && searchable && trimmed === "" ? tx.searchPrompt : tx.noOptions);
  const message = isLoading
    ? loadingMessage
    : creator.failed
      ? tx.createError
      : loadError
        ? tx.loadError
        : flat.length === 0
          ? emptyText
          : null;

  const focusControl = () => (searchable ? inputRef.current : comboRef.current)?.focus();

  // Si se deshabilita con el menú abierto, se cierra.
  useEffect(() => {
    if (disabled) {
      setOpen(false);
      setQuery("");
    }
  }, [disabled]);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(-1);
  }, []);

  const openMenu = (edge: "selected" | "first" | "last" = "selected") => {
    if (disabled || readOnly) return;
    setOpen(true);
    setActiveIndex(initialActiveIndex(flat, currentValues, edge));
  };

  // Tras elegir: simple cierra; múltiple sigue abierto con la búsqueda limpia para elegir otra.
  const afterPick = (optionValue: KapiSelectPrimitive | null) => {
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

  /** Con `multiple`, Shift + click marca o desmarca el tramo desde la última opción alternada. */
  const choose = (option: KapiSelectOption<T, KapiSelectPrimitive>, shift = false) => {
    if (option.disabled) return;
    if (isCreateRow(option)) {
      creator.create(trimmed);
      return;
    }
    if (multiple) {
      const choices = flat.filter((o) => !isCreateRow(o));
      const ids = choices.map((o) => o.value);
      const selectable = new Set(choices.filter((o) => !o.disabled).map((o) => o.value));
      const on = optionRange.toggle({
        selected: new Set(currentSet),
        ids,
        target: option.value,
        shift,
        isSelectable: (value) => selectable.has(value)
      });
      // El valor conserva el orden de selección: las que siguen quedan donde estaban, las nuevas al final.
      commit([
        ...currentValues.filter((v) => on.has(v)),
        ...ids.filter((v) => on.has(v) && !currentSet.has(v))
      ]);
      afterPick(option.value);
      return;
    }
    const next = toggleValue(current, option.value, multiple);
    if (next === current) {
      if (allowDeselect) {
        commit(null);
        setQuery("");
      }
      closeMenu();
      return;
    }
    commit(next);
    afterPick(option.value);
  };

  const removeValue = (optionValue: KapiSelectPrimitive) =>
    commit(currentValues.filter((v) => v !== optionValue));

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

  // El menú está portaleado, así que no es hijo del wrapper en el DOM.
  useOutsidePress(showMenu, [wrapRef, menuRef], closeMenu);

  // La opción activa siempre visible al navegar con teclado.
  useEffect(() => {
    if (!showMenu || active < 0) return;
    const el = menuRef.current?.querySelector<HTMLElement>(`[data-kapisel-index="${active}"]`);
    el?.scrollIntoView?.({ block: "nearest" });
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
    creator.resetError();
    // Async: la lista llega con la carga (que fija la activa). Sync: misma regla que el render (`menuItems`),
    // así sin coincidencias la activa es "Crear …".
    setActiveIndex(
      isAsync
        ? -1
        : nextActiveIndex(
            -1,
            "first",
            menuItems(
              filterOptions(sourceOptions, text),
              text,
              createAllowed,
              createRowLabel(tx.create, text)
            )
          )
    );
  };

  const handleTypeahead = (key: string) => {
    const index = findTypeaheadIndex(
      flat,
      typeahead(key),
      open ? active : flat.findIndex((o) => currentSet.has(o.value))
    );
    if (index < 0) return;
    if (!open) setOpen(true);
    setActiveIndex(index);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    // Solo lectura: el foco y Tab siguen; ninguna tecla abre ni cambia el valor.
    if (disabled || readOnly) return;
    const action = selectKeyAction(event, {
      open,
      searchable,
      multiple,
      query,
      valueCount: currentValues.length,
      clearable: clearable && !isAll
    });
    if (!action) return;
    if (action.prevent) event.preventDefault();
    if (action.stop) event.stopPropagation();
    const { intent } = action;
    switch (intent.type) {
      case "open":
        openMenu(intent.edge);
        break;
      case "move":
        setActiveIndex(nextActiveIndex(active, intent.to, flat));
        break;
      case "choose": {
        const option = active >= 0 ? flat[active] : undefined;
        if (option) choose(option);
        break;
      }
      case "close":
        closeMenu();
        break;
      case "removeLast":
        removeValue(currentValues[currentValues.length - 1]!);
        break;
      case "clear":
        clearAll();
        break;
      case "typeahead":
        handleTypeahead(intent.key);
        break;
    }
  };

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    // El foco que va a una parte del propio control (chip, limpiar, menú portaleado) no es salir.
    if (!focusLeaves(event.relatedTarget, wrapRef.current, menuRef.current)) return;
    if (open) closeMenu();
    onBlur?.(event);
  };

  const menuRoot = showMenu ? resolveKapiRoot(wrapRef.current) : null;
  // El menú abraza al grupo o al chip: su ancho sale de las opciones montadas.
  const hugMenu = group !== null || chip;
  const virtual = resolveVirtualMenu({
    virtual: virtualProp,
    count: flat.length,
    contentSized: hugMenu,
    customRows: renderOption !== undefined
  });

  // Comunes al elemento que lleva role="combobox" (el input si hay búsqueda; el div si no).
  const comboAria = {
    role: "combobox" as const,
    // id, ayuda, invalid y required del `KapiField` que lo envuelve; sin campo, solo lo propio.
    ...fieldControlProps(field, {
      id: controlId,
      describedBy: valueTextId,
      invalid,
      required,
      labelable: searchable,
      ariaLabel
    }),
    "aria-haspopup": "listbox" as const,
    "aria-expanded": showMenu,
    "aria-controls": showMenu ? listboxId : undefined,
    "aria-activedescendant": showMenu && active >= 0 ? optionId(active) : undefined,
    "aria-label": ariaLabel,
    "aria-disabled": disabled || undefined,
    "aria-readonly": readOnly || undefined,
    "aria-busy": busy || undefined
  };

  // Un valor sin opción resuelta (las opciones no llegaron, o no lo traen) tiene una opción de respaldo
  // con el valor como label: nunca se muestra (un id en pantalla), en su lugar va un «…» neutro.
  const unresolved = useMemo(
    () => new Set(isAll ? [] : selected.filter((opt) => !resolved.includes(opt)).map((opt) => opt.value)),
    [isAll, selected, resolved]
  );
  const shownLabel = (opt: KapiSelectOption<T, KapiSelectPrimitive>) =>
    unresolved.has(opt.value) ? UNRESOLVED_LABEL : opt.label;
  // Contenido propio del disparador cerrado (`renderValue`); `null` = el dibujo por defecto. Con un
  // valor sin resolver no se llama: recibiría el id como label.
  const customValue =
    renderValue && hasValue && !isAll && unresolved.size === 0 ? renderValue(selected) : null;
  // El chip es un filtro de una línea: con varios valores muestra el primero y cuántos más, nunca una caja por valor.
  const inOneLine = !multiple || (chip && customValue === null);
  const moreCount = multiple && inOneLine ? selected.length - 1 : 0;

  const singleSlot = slot(SELECT_SLOTS, "single", classNames, moreCount > 0 && "kapisel__single--counted");
  const singleUnresolved =
    customValue === null && selected[0] !== undefined && unresolved.has(selected[0].value);
  const singleNode = (
    <span
      {...singleSlot}
      className={singleUnresolved ? `${singleSlot.className} kapisel__unresolved` : singleSlot.className}
      aria-hidden="true"
      title={singleUnresolved ? undefined : textTitle(customValue ?? selected[0]?.label)}
    >
      {moreCount > 0 && selected[0] ? (
        <>
          <span>{shownLabel(selected[0])}</span>
          <span {...slot(SELECT_SLOTS, "more", classNames)}>+{moreCount}</span>
        </>
      ) : (
        (customValue ?? (selected[0] ? shownLabel(selected[0]) : null))
      )}
    </span>
  );

  const placeholderNode = !hasValue && !showQuery && (
    <span {...slot(SELECT_SLOTS, "placeholder", classNames)} aria-hidden="true">
      {placeholder}
    </span>
  );

  return own.wrap(
    <div
      ref={wrapWithReset}
      {...slot(
        SELECT_SLOTS,
        "root",
        classNames,
        selectClasses({
          size,
          open: showMenu,
          disabled,
          readOnly,
          multi: multiple,
          chip,
          pending,
          invalid: esInvalido,
          className
        })
      )}
      style={withControlSize(size, style)}
      onMouseDown={handleWrapMouseDown}
    >
      {chip && icon ? <span {...slot(SELECT_SLOTS, "icon", classNames)}>{icon}</span> : null}
      {chip && chipLabel && (
        <span {...slot(SELECT_SLOTS, "label", classNames)} aria-hidden="true">
          {chipLabel}:
        </span>
      )}
      <div {...slot(SELECT_SLOTS, "values", classNames)}>
        {multiple && customValue !== null && (
          <span {...slot(SELECT_SLOTS, "single", classNames)} aria-hidden="true">
            {customValue}
          </span>
        )}
        {!inOneLine &&
          customValue === null &&
          selected.map((opt) => (
            <span key={selectValueKey(opt.value)} {...slot(SELECT_SLOTS, "tag", classNames)}>
              <span {...slot(SELECT_SLOTS, "tagLabel", classNames)}>{shownLabel(opt)}</span>
              <button
                type="button"
                tabIndex={-1}
                data-kapisel-action
                {...slot(SELECT_SLOTS, "tagRemove", classNames)}
                aria-label={`${tx.remove} ${unresolved.has(opt.value) ? tx.loading : opt.label}`}
                disabled={disabled}
                hidden={readOnly || undefined}
                onClick={() => removeValue(opt.value)}
              >
                <X size={12} strokeWidth={2.6} aria-hidden="true" />
              </button>
            </span>
          ))}

        {searchable ? (
          <div className="kapisel__inputwrap">
            {inOneLine && hasValue && !showQuery && singleNode}
            {placeholderNode}
            <input
              {...comboAria}
              ref={setInputRef}
              type="text"
              {...slot(SELECT_SLOTS, "input", classNames)}
              autoComplete="off"
              aria-autocomplete="list"
              disabled={disabled}
              readOnly={readOnly || undefined}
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
            {...slot(SELECT_SLOTS, "combo", classNames)}
            tabIndex={disabled ? -1 : 0}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
          >
            {inOneLine && hasValue && singleNode}
            {placeholderNode}
          </div>
        )}
      </div>

      {/* Valor para lectores de pantalla (el visible es aria-hidden). */}
      <span id={valueTextId} className="kapisel__sr">
        {displayLabel(
          selected.map((opt) => (unresolved.has(opt.value) ? { label: tx.loading } : opt)),
          placeholder
        )}
      </span>

      {busy && (
        <span
          {...slot(SELECT_SLOTS, "spinner", classNames, "kapi-spinner kapi-spinner--sm")}
          aria-hidden="true"
        />
      )}
      {clearable && hasValue && !isAll && !disabled && !readOnly && (
        <button
          type="button"
          tabIndex={-1}
          data-kapisel-action
          {...slot(SELECT_SLOTS, "clear", classNames)}
          aria-label={tx.clear}
          onClick={clearAll}
        >
          <X size={15} strokeWidth={2.4} aria-hidden="true" />
        </button>
      )}
      <span {...slot(SELECT_SLOTS, "caret", classNames)} aria-hidden="true">
        <ChevronDown size={chip ? 14 : 17} strokeWidth={2.2} />
      </span>

      {name &&
        (multiple ? (
          currentValues.map((v) => (
            <input key={selectValueKey(v)} type="hidden" name={name} value={String(v)} />
          ))
        ) : (
          <input type="hidden" name={name} value={isAll || current === null ? "" : String(current)} />
        ))}

      {menuRoot && (
        <KapiSelectMenu<T>
          root={menuRoot}
          classNames={classNames}
          ref={menuRef}
          side={menuPlace?.side === "top" ? "top" : "bottom"}
          hug={hugMenu}
          style={menuStyle}
          listboxId={listboxId}
          optionId={optionId}
          multiple={multiple}
          aria-label={ariaLabel}
          rows={rows}
          createRow={createRow}
          createIndex={flat.length - 1}
          loading={isLoading}
          empty={flat.length === 0}
          message={message}
          active={active}
          values={currentValues}
          renderOption={renderOption}
          query={query}
          virtual={virtual}
          onHover={setActiveIndex}
          onChoose={choose}
        />
      )}
    </div>
  );
}) as unknown as KapiSelectComponent;
