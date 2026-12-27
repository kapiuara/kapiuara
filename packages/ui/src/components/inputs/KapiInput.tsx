import {
  useId,
  useRef,
  useEffect,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type TextareaHTMLAttributes
} from "react";
import { Eye, EyeOff, X } from "lucide-react";
import type { KapiFieldStatus, KapiFieldVisualStatus } from "./KapiField";
import { useOwnField } from "./ownField";
import { useDelayedBusy } from "./useDelayedBusy";
import { KapiSpinner } from "../feedback/KapiSpinner";
import { fieldControlProps, joinIds, resolveFieldMessage, type KapiFieldHelpPosition } from "./fieldLogic";
import { useKapiInputGroup } from "./KapiInputGroup";
import { resolveGroupSize } from "./inputGroupLogic";
import { hasAdornments, hasValue, inputBoxClasses, present, tipoDeCampo } from "./inputLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { controlSizeName, withControlSize, type KapiControlSize, type KapiSize } from "../scaleLogic";
import { slot } from "../slotsLogic";
import { INPUT_SLOTS } from "./inputSlots";
import type { KapiClassNames } from "../slotCatalog";
import "./KapiInput.css";
import "./inputAutofill.css";

/** Un paso de la escala compartida (`xs` … `xl`) o el alto en px. */
export type KapiInputSize = KapiControlSize;

/** Partes de `KapiInput` que acepta `classNames` (las de la caja de adornos). */
export type KapiInputClassNames = KapiClassNames<"input">;

/** Props propias del design system, comunes a input y textarea. */
type KapiInputOwnProps = {
  /**
   * Escala de control compartida con botones y selects: `xs` · `sm` · `md` · `lg` · `xl`. Un número es
   * el alto en px (escape: relleno y letra quedan los de `md`).
   * @default "md"
   */
  size?: KapiInputSize | undefined;
  /** Marca el campo inválido: borde rojo, `aria-invalid` y la ayuda en color de error. Gana sobre `status`. */
  invalid?: boolean | undefined;
  /** Validación no erróneo: borde verde (`ok`) u ocupado (`pending`). Para marcar un error usa `invalid`. */
  status?: KapiFieldStatus | undefined;
  /**
   * Angosto y centrado (notas, cantidades en celdas).
   *
   * **Es sólo la FORMA, no el comportamiento**: no valida, no limita, no pone flechas y no cambia
   * el `type`. Para un campo numérico de verdad —con − / +, mínimo, máximo y ajuste al salir— va
   * `KapiNumberStepper`. El nombre corto se presta a confusión y ya costó un error en una
   * migración real.
   */
  num?: boolean | undefined;
  /**
   * Letra monoespaciada, para valores que se leen carácter por carácter (una clave, una expresión,
   * un JSON, un código). Sólo la letra: no cambia el `type` ni valida.
   */
  mono?: boolean | undefined;
  /** Etiqueta. Si hay `label` o `help`, el control se envuelve en un `KapiField`. */
  label?: ReactNode | undefined;
  /** Agrega el asterisco de obligatorio a la etiqueta. */
  required?: boolean | undefined;
  /** Ayuda / mensaje de error bajo el control (toma el color de `invalid` o `status`). */
  help?: ReactNode | undefined;
  /**
   * El motivo por el que el campo está mal. Reemplaza a `help` y lo marca inválido (rojo, ícono y
   * `role="alert"`). Es lo que entregan las librerías de formularios: un mensaje, no un booleano.
   * Un error que React no pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid` y `status`.
   */
  error?: ReactNode | undefined;
  /** Clase del `KapiField` contenedor (si lo hay). `className` va al control. */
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
};

/** Textos fijos del input (prop `labels`). */
export type KapiInputLabels = {
  /** `aria-label` del botón de limpiar. */
  clear: string;
  /** Nombre del botón del ojo cuando la contraseña está oculta (ver `reveal`). */
  show: string;
  /** Nombre del botón del ojo cuando la contraseña está a la vista. */
  hide: string;
};

export const DEFAULT_INPUT_LABELS: KapiInputLabels = {
  clear: "Limpiar",
  show: "Mostrar la contraseña",
  hide: "Ocultar la contraseña"
};

/**
 * Adornos del input (sólo `<input>`, no `multiline`). Con alguno, el input se envuelve en una caja
 * (`.kapi-inputbox`) que lleva el borde, el fondo y el anillo de foco; sin ninguno el markup es el de siempre.
 */
type KapiInputAdornmentProps = {
  /** Ícono al inicio. Decorativo (`aria-hidden`). */
  startIcon?: ReactNode;
  /** Ícono al final. Decorativo (`aria-hidden`). */
  endIcon?: ReactNode;
  /**
   * El campo está trabajando (una búsqueda en el servidor): un spinner chico reemplaza al `startIcon`
   * (o va al inicio si no hay), el `<input>` toma `aria-busy` y un aviso para lectores dice
   * `loadingLabel`. Se muestra recién a los 150 ms y, una vez a la vista, dura al menos 300 ms: una
   * respuesta rápida no parpadea. Pasarlo (aun en `false`) arma la caja de adornos desde el principio,
   * así el input no se remonta ni pierde el foco cuando cambia.
   */
  loading?: boolean | undefined;
  /** Texto del aviso mientras `loading`. @default "Buscando…" */
  loadingLabel?: string | undefined;
  /** Texto corto antes del valor (`$`, `+54`). Lo leen los lectores (se suma a `aria-describedby`). */
  prefix?: ReactNode;
  /** Texto corto después del valor (`kg`, `ARS`). Lo leen los lectores (se suma a `aria-describedby`). */
  suffix?: ReactNode;
  /** Botón para vaciar el campo; aparece sólo con valor. Dispara `onChange` con `""` y deja el foco en el input. */
  clearable?: boolean | undefined;
  /**
   * Ojo para ver y tapar la contraseña. Va con `type="password"`.
   *
   * **Se alcanza con Tab, a diferencia del botón de limpiar.** Ese se deja fuera del tabulador
   * porque tiene alternativa —seleccionar todo y borrar—; el ojo no tiene ninguna, y quien escribe
   * con el teclado y quiere revisar lo que tipeó se quedaría sin forma de hacerlo. Anuncia su
   * estado con `aria-pressed` y cambia de nombre (`show` / `hide` del locale).
   *
   * No se guarda nada: al volver a montar el campo, la contraseña arranca tapada.
   */
  reveal?: boolean | undefined;
  /** Avisa que se limpió (además del `onChange`). */
  onClear?: (() => void) | undefined;
  /**
   * Atajo de teclado que enfoca el campo (`"/"`, `"Control+K"`), dibujado como `<kbd>` al final mientras el
   * campo está vacío y anunciado con `aria-keyshortcuts`. Sólo presentación: la app registra la tecla
   * (p. ej. con `useHotkey`).
   */
  shortcut?: string | undefined;
  /** Textos fijos (botón de limpiar). */
  labels?: KapiLabelsOverride<KapiInputLabels> | undefined;
  /**
   * Clases por parte de la caja de adornos: `classNames={{ startIcon: "mi-icono" }}`. Se suman a las
   * propias, no las reemplazan. Sin adornos no hay partes que retocar (el control es la raíz).
   */
  classNames?: KapiInputClassNames | undefined;
};

/**
 * `prefix` se omite de los atributos HTML: el global `prefix` (RDFa) choca con el adorno del mismo nombre.
 * Con adornos, `className` va a la caja (es la que se ve y ocupa el lugar); sin adornos, al `<input>`.
 */
export type KapiInputProps = KapiInputOwnProps &
  KapiInputAdornmentProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> & {
    multiline?: false | undefined;
    /** Ref al `<input>`. */
    ref?: Ref<HTMLInputElement> | undefined;
  };

/** El textarea no lleva adornos. */
export type KapiTextareaProps = KapiInputOwnProps & {
  [K in keyof KapiInputAdornmentProps]?: never | undefined;
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "size" | "prefix"> & {
    /** Renderiza un `<textarea>` en vez de un `<input>`. */
    multiline: true;
    /** Ref al `<textarea>`. */
    ref?: Ref<HTMLTextAreaElement> | undefined;
  };

/** Vacía un input nativo de forma que React lo vea como un tipeo: así dispara el `onChange` del dueño. */
const clearNativeInput = (el: HTMLInputElement) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(el, "");
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

/** Clases del control. Pura y exportada: es lo que se testea (no el markup). */
export const inputClasses = ({
  size = "md",
  status,
  num = false,
  mono = false,
  className = ""
}: {
  size?: KapiInputSize | undefined;
  status?: KapiFieldVisualStatus | undefined;
  num?: boolean | undefined;
  mono?: boolean | undefined;
  className?: string | undefined;
} = {}): string =>
  [
    "kapi-input",
    `kapi-input--${controlSizeName(size)}`,
    num && "kapi-input--num",
    mono && "kapi-input--mono",
    status && `kapi-input--${status}`,
    className
  ]
    .filter(Boolean)
    .join(" ");

type KapiInputComponent = {
  (props: KapiInputProps): ReactElement | null;
  (props: KapiTextareaProps): ReactElement | null;
  displayName?: string | undefined;
};

const KapiInputImpl = (props: KapiInputProps | KapiTextareaProps) => {
  const {
    size: sizeProp,
    invalid: invalidProp,
    status: statusProp,
    num,
    mono,
    label,
    required,
    help,
    error,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    className,
    multiline,
    id,
    startIcon,
    endIcon,
    loading,
    loadingLabel = "Buscando…",
    prefix,
    suffix,
    clearable,
    onClear,
    reveal,
    shortcut,
    labels,
    classNames,
    ref: refProp,
    ...rest
  } = props;
  // Con `multiline` es del textarea; si no, del input (lo garantizan las sobrecargas).
  const ref = refProp as Ref<HTMLInputElement | HTMLTextAreaElement> | undefined;
  const { invalid, status } = resolveFieldMessage(error, help, invalidProp, statusProp);
  const tx = useLabels("input", DEFAULT_INPUT_LABELS, labels);
  // Dentro de un `KapiInputGroup` sin tamaño propio, toma el del grupo.
  const size = resolveGroupSize(sizeProp, useKapiInputGroup()?.size);
  const adorned =
    !multiline &&
    (loading !== undefined ||
      hasAdornments({ startIcon, endIcon, prefix, suffix, clearable, reveal, shortcut }));
  const busy = useDelayedBusy(loading === true);
  /*
   * La contraseña arranca SIEMPRE tapada y no se guarda la elección: que un campo recuerde estar
   * a la vista es una fuga esperando a la persona de al lado.
   */
  const [revealed, setRevealed] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { style: styleProp, ...restoSinEstilo } = rest as InputHTMLAttributes<HTMLInputElement>;
  // Un alto propio (`size={36}`) viaja como `--kapi-ctl-h` en el estilo de lo que se ve.
  const style = withControlSize(size, styleProp);
  const inputRest = restoSinEstilo as InputHTMLAttributes<HTMLInputElement>;
  /*
   * Deshabilitar el campo TAPA la contraseña.
   *
   * El ojo se esconde cuando está deshabilitado —no tiene sentido un control sobre algo que no se
   * puede tocar—, y sin esto el estado quedaba puesto: un formulario que se deshabilita mientras
   * envía dejaba la contraseña en claro y SIN control para taparla. Se resetea el estado, así que
   * al volver a habilitarse tampoco reaparece sola.
   */
  useEffect(() => {
    if (inputRest.disabled) setRevealed(false);
  }, [inputRest.disabled]);
  // La decisión vive en `tipoDeCampo` para poder probar el caso del `disabled`: ver su JSDoc.
  const tipoForzado = tipoDeCampo({ reveal, revealed, disabled: inputRest.disabled });
  // No controlado: se sigue si hay texto para mostrar el botón de limpiar.
  const [innerFilled, setInnerFilled] = useState(() => hasValue(inputRest.defaultValue));
  const own = useOwnField({
    id,
    label,
    help,
    error,
    required,
    invalid: invalidProp,
    status: statusProp,
    fieldClassName,
    helpPosition,
    labelSize,
    errorAnnounce,
    takesError: "error" in props
  });
  const { controlId, helpId } = own;
  const affixId = useId();
  const prefixId = adorned && present(prefix) ? `${affixId}-prefix` : undefined;
  const suffixId = adorned && present(suffix) ? `${affixId}-suffix` : undefined;
  const a11y = {
    // Si se envuelve solo, el `for` del label lo nombra; si no, toma el del `KapiField` que lo contiene.
    ...fieldControlProps(own.outer, {
      id: controlId,
      describedBy: joinIds(
        helpId,
        (rest as { "aria-describedby"?: string | undefined })["aria-describedby"],
        prefixId,
        suffixId
      ),
      invalid
    }),
    required,
    ...(adorned
      ? slot(INPUT_SLOTS, "control", classNames, mono && "kapi-input--mono")
      : { className: inputClasses({ size, status, num, mono, className }) })
  };

  const setRefs = (el: HTMLInputElement | null) => {
    inputRef.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) (ref as { current: HTMLInputElement | HTMLTextAreaElement | null }).current = el;
  };
  const filled = inputRest.value !== undefined ? hasValue(inputRest.value) : innerFilled;
  const clear = () => {
    const el = inputRef.current;
    if (!el) return;
    clearNativeInput(el);
    setInnerFilled(false);
    el.focus();
    onClear?.();
  };
  // Un clic en la caja (íconos, prefijo) enfoca el input; el botón de limpiar no le roba el foco.
  const focusFromBox = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === inputRef.current || inputRest.disabled) return;
    e.preventDefault();
    inputRef.current?.focus();
  };

  const control = multiline ? (
    <textarea
      ref={ref as Ref<HTMLTextAreaElement>}
      {...(restoSinEstilo as TextareaHTMLAttributes<HTMLTextAreaElement>)}
      {...a11y}
      style={style}
    />
  ) : adorned ? (
    <div
      className={inputBoxClasses({ size, status, disabled: inputRest.disabled, className })}
      /* `style` acompaña a `className`: con adornos los dos van a la CAJA, que es la que se ve y
         ocupa el lugar. Si el estilo bajaba al `<input>`, un margen del consumidor quedaba
         encerrado adentro y la página no crecía. */
      style={style}
      onMouseDown={focusFromBox}
    >
      {(busy || present(startIcon)) && (
        <span {...slot(INPUT_SLOTS, "startIcon", classNames)} aria-hidden="true">
          {busy ? <KapiSpinner size="xs" decorative /> : startIcon}
        </span>
      )}
      {present(prefix) && (
        <span id={prefixId} {...slot(INPUT_SLOTS, "prefix", classNames)}>
          {prefix}
        </span>
      )}
      <input
        ref={setRefs}
        {...inputRest}
        {...a11y}
        {...(tipoForzado ? { type: tipoForzado } : {})}
        aria-busy={busy || undefined}
        aria-keyshortcuts={inputRest["aria-keyshortcuts"] ?? (shortcut || undefined)}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          setInnerFilled(hasValue(e.target.value));
          inputRest.onChange?.(e);
        }}
      />
      {present(suffix) && (
        <span id={suffixId} {...slot(INPUT_SLOTS, "suffix", classNames)}>
          {suffix}
        </span>
      )}
      {reveal && !inputRest.disabled && (
        <button
          type="button"
          {...slot(INPUT_SLOTS, "reveal", classNames)}
          aria-label={revealed ? tx.hide : tx.show}
          aria-pressed={revealed}
          onClick={() => setRevealed((v) => !v)}
        >
          {revealed ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      )}
      {clearable && filled && !inputRest.disabled && !inputRest.readOnly && (
        <button
          type="button"
          tabIndex={-1}
          {...slot(INPUT_SLOTS, "clear", classNames)}
          aria-label={tx.clear}
          onClick={clear}
        >
          <X aria-hidden="true" />
        </button>
      )}
      {shortcut && !filled && (
        <kbd {...slot(INPUT_SLOTS, "kbd", classNames)} aria-hidden="true">
          {shortcut}
        </kbd>
      )}
      {present(endIcon) && (
        <span {...slot(INPUT_SLOTS, "endIcon", classNames)} aria-hidden="true">
          {endIcon}
        </span>
      )}
      {loading !== undefined && (
        <span role="status" aria-live="polite" className="kapi-sr-only">
          {busy ? loadingLabel : ""}
        </span>
      )}
    </div>
  ) : (
    <input ref={ref as Ref<HTMLInputElement>} {...inputRest} {...a11y} style={style} />
  );

  return own.wrap(control);
};

/**
 * Campo de texto (`.kapi-input`). `<input>` por defecto; con `multiline` es un `<textarea>`.
 * Con `label` / `help` se envuelve en un `KapiField` y conecta label, ayuda y `aria-invalid`.
 * Adornos opcionales (`startIcon`, `endIcon`, `prefix`, `suffix`, `clearable`, `shortcut`): ver
 * `KapiInputAdornmentProps`.
 *
 * **Dos formas de marcado.** Sin adornos es `<input class="kapi-input">`. Con alguno pasa a ser
 * `<div class="kapi-inputbox">` (borde, fondo y foco) con `<input class="kapi-inputbox__control">`
 * adentro. `className`/`style` van a lo que se ve en cada forma; un CSS escrito contra `.kapi-input`
 * no toca la segunda. Ver "Formularios" en el README.
 */
export const KapiInput = KapiInputImpl as KapiInputComponent;
KapiInput.displayName = "KapiInput";
