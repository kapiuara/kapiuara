import {
  createContext,
  useContext,
  useId,
  useMemo,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref
} from "react";
import { AlertTriangle, CheckCircle2, LoaderCircle } from "lucide-react";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { FIELD_SLOTS } from "./fieldSlots";

/** Partes de `KapiField` que acepta `classNames`. */
export type KapiFieldClassNames = KapiClassNames<"field">;
import "./KapiField.css";
import {
  fieldContextValue,
  fieldIds,
  fieldLabelSizeClass,
  fieldMessagePlacement,
  fieldMessageRole,
  resolveFieldMessage,
  type KapiFieldContextValue,
  type KapiFieldHelpPosition,
  type KapiFieldStatus,
  type KapiFieldVisualStatus
} from "./fieldLogic";
import { present } from "./inputLogic";
import { lengthValue } from "../layout/layoutPrimitives";
import type { KapiSize } from "../scaleLogic";

/**
 * `pending` es para mientras una validación asíncrona resuelve: el campo se marca ocupado pero NO
 * inválido, porque pintarlo en rojo antes de saber el resultado le miente a quien lo está usando.
 */
export type { KapiFieldContextValue, KapiFieldHelpPosition, KapiFieldStatus, KapiFieldVisualStatus };

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor; el `id` del control es `htmlFor`. */
export type KapiFieldProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz del campo. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte: `classNames={{ required: "mi-asterisco" }}`. */
  classNames?: KapiFieldClassNames | undefined;
  /** Texto de la etiqueta. */
  label?: ReactNode | undefined;
  /** `id` del control que etiqueta. Opcional: sin él se genera uno y el control lo toma del contexto. */
  htmlFor?: string | undefined;
  /** Agrega el asterisco de obligatorio a la etiqueta y `aria-required` al control. */
  required?: boolean | undefined;
  /** Texto de ayuda / error bajo el control. */
  help?: ReactNode | undefined;
  /**
   * Dónde va la ayuda: `below` bajo el control, `above` entre la etiqueta y el control. El mensaje de
   * `error` queda siempre abajo. En los dos casos el control la toma por `aria-describedby`.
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
   * El motivo por el que el campo está mal. Reemplaza a `help` y marca el campo inválido: se pinta en
   * rojo, con ícono y `role="alert"`. Es lo que entregan las librerías de formularios (un mensaje, no
   * un booleano), así que evita escribir `invalid={Boolean(e)} help={e ?? "pista"}` en cada campo y
   * que las dos props se desincronicen dejando un campo rojo sin motivo visible. Un error que React no
   * pinta (`true`, `""`, `null`) no marca nada. Gana sobre `invalid` y `status`.
   */
  error?: ReactNode | undefined;
  /**
   * Con `false` el mensaje de error no lleva `role="alert"` ni región viva: sigue atado al control
   * por `aria-describedby`. Para un formulario con `KapiErrorSummary`, que ya anuncia una vez.
   * @default true
   */
  errorAnnounce?: boolean | undefined;
  /** `id` del texto de ayuda. Opcional: sin él se deriva del id del control. */
  helpId?: string | undefined;
  /**
   * Marca el campo inválido: el control queda `aria-invalid`, la ayuda se pinta de error con ícono e
   * interrumpe (`role="alert"`). Gana sobre `status`.
   */
  invalid?: boolean | undefined;
  /**
   * Estado de validación no erróneo: `ok` pinta la ayuda en verde con ícono; `pending` deja el control
   * `aria-busy` y anuncia la ayuda sin interrumpir (`aria-live="polite"`), que es lo que corresponde
   * cuando todavía no pasó nada. Para marcar un error usa `invalid`.
   */
  status?: KapiFieldStatus | undefined;
  /** Solo lectura: el control que va adentro se enfoca y se copia, pero no se edita ni se abre. */
  readOnly?: boolean | undefined;
  /**
   * Ancho del campo, según el dato que lleva: `"xs"` 120px (un número, un código corto), `"sm"` 160px
   * (una fecha, un rol), `"md"` 240px (un nombre, un estado), `"lg"` 360px (una búsqueda, un título),
   * `"full"` todo el ancho. Los nombres nunca pasan el ancho disponible (`min(…, 100%)`). Para una
   * fila de filtros o un `KapiCluster`. Número = px o largo CSS siguen andando, en desuso.
   */
  width?: KapiFieldWidth | number | (string & {}) | undefined;
  /**
   * Ancho mínimo del campo, con los mismos nombres que `width`: en una fila que baja de línea, no se
   * achica de ahí. Número = px o largo CSS siguen andando, en desuso.
   */
  minWidth?: KapiFieldWidth | number | (string & {}) | undefined;
  /**
   * Crece con el espacio libre de la fila: `true` reparte en partes iguales (`flex: 1`), un número es
   * la proporción (`grow={2}` toma el doble que un `grow`). Junto con `minWidth`, el campo se estira
   * y baja de línea al llegar a su mínimo.
   */
  grow?: boolean | number | undefined;
  /** El control del campo (input, select…); recibe `id`, `aria-describedby` y estado del contexto. */
  children: ReactNode;
};

/**
 * Anchos con nombre de un campo, según el dato: `xs` 120px (un número, un código corto), `sm` 160px
 * (una fecha, un rol), `md` 240px (un nombre, un estado), `lg` 360px (una búsqueda, un título) y
 * `full` (todo el ancho).
 */
export type KapiFieldWidth = "xs" | "sm" | "md" | "lg" | "full";

/* `100%` es del ancho del padre. Una fila que mide lo que su contenido (las acciones de `KapiPageHeader`)
   no lo tiene: al medir no cuenta y al dibujar sí, y el campo se sale. Ahí la fila pisa la variable. */
const FIELD_WIDTHS: Readonly<Record<KapiFieldWidth, string>> = {
  xs: "min(120px, var(--kapi-field-avail, 100%))",
  sm: "min(160px, var(--kapi-field-avail, 100%))",
  md: "min(240px, var(--kapi-field-avail, 100%))",
  lg: "min(360px, var(--kapi-field-avail, 100%))",
  full: "100%"
};

/** Interno (no sale por el barrel): el largo CSS de un ancho con nombre, de un número o de un largo. */
export const fieldWidthValue = (width: KapiFieldWidth | number | string): string | undefined =>
  typeof width === "string" && width in FIELD_WIDTHS
    ? FIELD_WIDTHS[width as KapiFieldWidth]
    : lengthValue(width);

/**
 * Estilo de tamaño del contenedor: sólo las propiedades pedidas, y el `style` del consumidor encima
 * (gana en la misma propiedad). Sin nada pedido devuelve el `style` tal cual.
 */
const fieldSizeStyle = (
  width: KapiFieldWidth | number | string | undefined,
  minWidth: KapiFieldWidth | number | string | undefined,
  grow: boolean | number | undefined,
  style: CSSProperties | undefined
): CSSProperties | undefined => {
  const flex = grow === true ? 1 : typeof grow === "number" ? grow : undefined;
  if (width === undefined && minWidth === undefined && flex === undefined) return style;
  return {
    ...(width === undefined ? {} : { width: fieldWidthValue(width) }),
    ...(minWidth === undefined ? {} : { minWidth: fieldWidthValue(minWidth) }),
    ...(flex === undefined ? {} : { flex }),
    ...style
  };
};

const FieldContext = createContext<KapiFieldContextValue | null>(null);

/** Lo que el `KapiField` que envuelve al control le pasa (ids, required, invalid); `null` fuera de un campo. */
export const useKapiField = (): KapiFieldContextValue | null => useContext(FieldContext);

/** Clases del contenedor. Pura y exportada para testear. */
export const fieldClasses = (className = "", labelSize?: KapiSize): string =>
  ["kapi-field", fieldLabelSizeClass("kapi-field", labelSize), className].filter(Boolean).join(" ");

/** Clases del texto de ayuda según el estado. */
export const helpClasses = (status?: KapiFieldVisualStatus): string =>
  ["kapi-help", status && `kapi-help--${status}`].filter(Boolean).join(" ");

/**
 * Interno (no sale por el barrel): las líneas de ayuda y de mensaje de un campo, repartidas según
 * `helpPosition`. Única forma de dibujarlas: la usan `KapiField`, `KapiFieldset` y `KapiChoiceList`,
 * así la posición, el ícono y el `role="alert"` no divergen entre los tres.
 */
export const fieldMessages = ({
  message,
  description,
  status,
  helpId,
  descriptionId,
  hasError,
  helpPosition,
  errorAnnounce
}: {
  message: ReactNode;
  description: ReactNode;
  status: KapiFieldVisualStatus | undefined;
  /** `id` de la línea de mensaje; sin él no se dibuja. */
  helpId: string | undefined;
  /** `id` de la ayuda que sobrevive al error; sin él no se dibuja. */
  descriptionId: string | undefined;
  hasError: boolean;
  helpPosition: KapiFieldHelpPosition | undefined;
  errorAnnounce: boolean | undefined;
}): { above: ReactNode; below: ReactNode } => {
  /* La ayuda que sobrevive al error va ANTES del mensaje rojo, para que se lea primero la
     instrucción y después el motivo del rechazo. Sin error no existe. */
  const descriptionLine =
    descriptionId === undefined ? null : (
      <span key="description" id={descriptionId} className={helpClasses(undefined)}>
        {description}
      </span>
    );
  const messageLine =
    helpId === undefined ? null : (
      <span
        key="message"
        id={helpId}
        className={helpClasses(status)}
        role={fieldMessageRole(status, errorAnnounce)}
        aria-live={status === "pending" ? "polite" : undefined}
      >
        {status === "ok" && <CheckCircle2 size={13} strokeWidth={2.2} />}
        {status === "err" && <AlertTriangle size={13} strokeWidth={2.2} />}
        {status === "pending" && <LoaderCircle size={13} strokeWidth={2.2} className="kapi-spinner" />}
        {message}
      </span>
    );
  const placement = fieldMessagePlacement(hasError, helpPosition);
  const at = (position: KapiFieldHelpPosition): ReactNode => [
    placement.description === position ? descriptionLine : null,
    placement.message === position ? messageLine : null
  ];
  return { above: at("above"), below: at("below") };
};

/**
 * Wrapper de formulario: label + control + ayuda (con ícono si hay estado).
 * Los controles del design system que van adentro toman del contexto su id, la ayuda (`aria-describedby`),
 * `aria-invalid` y `aria-required`; no hace falta cablear ids a mano.
 */
export const KapiField = ({
  classNames,
  label,
  htmlFor,
  required = false,
  help: helpProp,
  helpPosition,
  labelSize,
  error,
  errorAnnounce,
  helpId: helpIdProp,
  invalid: invalidProp,
  status: statusProp,
  readOnly,
  width,
  minWidth,
  grow,
  className,
  style,
  children,
  ...rest
}: KapiFieldProps) => {
  const autoId = useId();
  const {
    message: help,
    description,
    status
  } = resolveFieldMessage(error, helpProp, invalidProp, statusProp);
  const hasHelp = present(help);
  const hasDescription = present(description);
  const { controlId, labelId, helpId } = fieldIds({ htmlFor, autoId, helpId: helpIdProp, hasHelp });
  /* `aria-describedby` acepta una LISTA, así que con error y ayuda se anuncian los dos, en el mismo
     orden en que se leen: primero la instrucción, después el motivo del rechazo. */
  const descriptionId = hasDescription ? `${helpId}-desc` : undefined;
  const describedBy = descriptionId ? `${descriptionId} ${helpId}` : helpId;
  const hasLabel = label != null;
  const ctx = useMemo<KapiFieldContextValue>(
    () =>
      fieldContextValue({
        controlId,
        labelId: hasLabel ? labelId : undefined,
        helpId: describedBy,
        required,
        status,
        readOnly
      }),
    [controlId, labelId, hasLabel, describedBy, required, status, readOnly]
  );
  const { above, below } = fieldMessages({
    message: help,
    description,
    status,
    helpId: hasHelp ? helpId : undefined,
    descriptionId,
    hasError: present(error),
    helpPosition,
    errorAnnounce
  });

  return (
    <FieldContext.Provider value={ctx}>
      <div
        {...rest}
        className={fieldClasses(className, labelSize)}
        style={fieldSizeStyle(width, minWidth, grow, style)}
      >
        {label != null && (
          <label id={labelId} htmlFor={controlId}>
            {label}
            {/* Elemento propio y no un nodo de texto suelto, para que se pueda pintar o
                  espaciar sin tocar el texto de la etiqueta. `aria-hidden` porque es decoración:
                  el control ya lleva `aria-required` y anunciarlo dos veces sólo estorba. */}
            {required && (
              <span {...slot(FIELD_SLOTS, "required", classNames)} aria-hidden="true">
                {"*"}
              </span>
            )}
          </label>
        )}
        {above}
        {children}
        {below}
      </div>
    </FieldContext.Provider>
  );
};
