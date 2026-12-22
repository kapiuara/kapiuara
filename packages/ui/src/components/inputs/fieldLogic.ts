import type { AriaAttributes, ReactNode, Ref } from "react";
import type { KapiSize } from "../scaleLogic";
import { present } from "./inputLogic";

/**
 * Estado de validación de un campo. `ok` (borde verde) y `pending` (validación asíncrona en curso:
 * ocupado, todavía no inválido) no son errores; el error se marca con `invalid`.
 */
export type KapiFieldStatus = "ok" | "pending";

/** Estado visual efectivo de un campo: `KapiFieldStatus` más `err`, que sale de `invalid` (borde y ayuda rojos). */
export type KapiFieldVisualStatus = KapiFieldStatus | "err";

/**
 * Dónde va la ayuda de un campo: `below` bajo el control, `above` entre la etiqueta (o la leyenda) y
 * el control, que es donde se lee una instrucción antes de responder.
 */
export type KapiFieldHelpPosition = "below" | "above";

/** Lo que un `KapiField` le pasa al control que tiene adentro. */
export type KapiFieldContextValue = {
  controlId: string;
  labelId?: string | undefined;
  helpId?: string | undefined;
  required: boolean;
  invalid: boolean;
  /** El campo está esperando una validación asíncrona: ocupado, pero todavía no inválido. */
  busy: boolean;
  /** El campo es de solo lectura: el control se enfoca y se copia, pero no se edita ni se abre. */
  readOnly?: boolean | undefined;
};

/**
 * Lo que un campo le pasa a su control. Única construcción del contexto: la usan `KapiField` y los
 * controles que se envuelven solos (`useOwnField`), así los dos caminos no divergen.
 */
export const fieldContextValue = ({
  controlId,
  labelId,
  helpId,
  required,
  status,
  readOnly
}: {
  controlId: string;
  labelId?: string | undefined;
  helpId?: string | undefined;
  required?: boolean | undefined;
  status?: KapiFieldVisualStatus | undefined;
  readOnly?: boolean | undefined;
}): KapiFieldContextValue => ({
  controlId,
  labelId,
  helpId,
  required: Boolean(required),
  invalid: status === "err",
  busy: status === "pending",
  ...(readOnly ? { readOnly: true } : {})
});

/**
 * Único lugar donde se resuelve el solo lectura de un control: la prop propia gana (también `false`);
 * sin ella, lo decide el `KapiField` que lo envuelve.
 */
export const resolveReadOnly = (own: boolean | undefined, field: KapiFieldContextValue | null): boolean =>
  own ?? field?.readOnly ?? false;

/** Suma ids para `aria-describedby`/`aria-labelledby`: sin vacíos ni repetidos; `undefined` si no queda ninguno. */
export const joinIds = (...ids: (string | undefined | null | false)[]): string | undefined => {
  const unique = [...new Set(ids.flatMap((id) => (id ? id.split(/\s+/).filter(Boolean) : [])))];
  return unique.length ? unique.join(" ") : undefined;
};

/** Ids del campo: el del control (`htmlFor` o automático), el del label y el de la ayuda. */
export const fieldIds = ({
  htmlFor,
  autoId,
  helpId,
  hasHelp
}: {
  htmlFor?: string | undefined;
  autoId: string;
  helpId?: string | undefined;
  hasHelp: boolean;
}): { controlId: string; labelId: string; helpId?: string | undefined } => {
  const controlId = htmlFor ?? autoId;
  return {
    controlId,
    labelId: `${controlId}-label`,
    ...(hasHelp ? { helpId: helpId ?? `${controlId}-help` } : {})
  };
};

/**
 * Atributos de accesibilidad del control: lo propio gana; la descripción del campo se suma a la propia.
 * Un control que no es un elemento etiquetable (`labelable: false`, p. ej. un `div` combobox) se nombra
 * con `aria-labelledby`, porque el `for` del label no le llega; salvo que ya tenga `aria-label`.
 */
export const fieldControlProps = (
  ctx: KapiFieldContextValue | null,
  own: {
    id?: string | undefined;
    describedBy?: string | undefined;
    invalid?: boolean | undefined;
    required?: boolean | undefined;
    busy?: boolean | undefined;
    labelable?: boolean | undefined;
    ariaLabel?: string | undefined;
  }
) => ({
  id: own.id ?? ctx?.controlId,
  "aria-describedby": joinIds(ctx?.helpId, own.describedBy),
  "aria-invalid": (own.invalid ?? ctx?.invalid) ? (true as const) : undefined,
  "aria-required": (own.required ?? ctx?.required) ? (true as const) : undefined,
  "aria-busy": (own.busy ?? ctx?.busy) ? (true as const) : undefined,
  "aria-labelledby": own.labelable === false && !own.ariaLabel ? ctx?.labelId : undefined
});

/**
 * Atributos de campo de un control nativo (checkbox, switch, radio, range): los `aria-*` propios ganan,
 * después `invalid`/`required` y por último el `KapiField`. Con `takeId: false` no toma el id del campo:
 * los radios de un grupo comparten el campo y no pueden repetir id (se nombran con su propio texto).
 */
export const nativeFieldProps = (
  ctx: KapiFieldContextValue | null,
  own: {
    id?: string | undefined;
    describedBy?: string | undefined;
    invalid?: boolean | undefined;
    required?: boolean | undefined;
    busy?: boolean | undefined;
    ariaInvalid?: AriaAttributes["aria-invalid"] | undefined;
    ariaRequired?: AriaAttributes["aria-required"] | undefined;
    takeId?: boolean | undefined;
  }
) => {
  const base = fieldControlProps(ctx, {
    id: own.id,
    describedBy: own.describedBy,
    invalid: own.invalid,
    required: own.required,
    busy: own.busy
  });
  return {
    id: own.takeId === false ? own.id : base.id,
    "aria-describedby": base["aria-describedby"],
    "aria-invalid": own.ariaInvalid ?? base["aria-invalid"],
    "aria-required": own.ariaRequired ?? base["aria-required"],
    "aria-busy": base["aria-busy"]
  };
};

/**
 * ¿El foco sale del control? `next` es el `relatedTarget` del blur; `containers` son las partes del
 * control (raíz, menú portaleado…). Sin destino (foco al `body`) cuenta como salida.
 */
export const focusLeaves = (next: EventTarget | null, ...containers: (Node | null | undefined)[]): boolean =>
  !(next instanceof Node && containers.some((c) => c?.contains(next)));

/** Asigna un nodo a una ref (función u objeto); sirve para combinar la ref propia con la del usuario. */
export const assignRef = <T>(ref: Ref<T> | undefined, node: T | null): void => {
  if (typeof ref === "function") ref(node);
  else if (ref) (ref as { current: T | null }).current = node;
};

/**
 * Único lugar donde se resuelve la validación de un control. `invalid` es el flag; `ok` y `pending`
 * no son errores y siguen en `status`. Devuelve el flag para `aria-invalid` (`undefined` = lo decide
 * el `KapiField`) y el estado visual efectivo (borde y ayuda). `invalid` gana: `true` pinta como
 * `err`; `false` lo apaga pero conserva `ok`/`pending`.
 */
export const resolveValidation = (
  invalid: boolean | undefined,
  status: KapiFieldStatus | undefined
): { invalid: boolean | undefined; status: KapiFieldVisualStatus | undefined } => {
  if (invalid === true) return { invalid: true, status: "err" };
  if (invalid === false) return { invalid: false, status };
  return { invalid: status ? false : undefined, status };
};

/**
 * Único lugar donde se decide QUÉ mensaje se muestra bajo el control y si el campo es inválido.
 *
 * `help` es la pista; `error` es el motivo por el que el campo está mal. Cuando hay error, el error
 * es el mensaje y el campo queda inválido: se pinta en rojo, con ícono y `role="alert"`.
 *
 * Existe porque sin ella el consumidor escribe dos props que tienen que coincidir
 * (`invalid={Boolean(e)} help={e ?? "pista"}`), y si se desincronizan queda un campo rojo SIN motivo
 * visible —un `aria-invalid` sin mensaje— sin que nada falle. Toda librería de formularios entrega un
 * MENSAJE y no un booleano, así que esa traducción caía en cada campo de cada pantalla.
 *
 * `description` es la ayuda que SOBREVIVE al error, y es lo único que los dibuja a los dos. Antes
 * se elegía uno: con error puesto la ayuda desaparecía, así que el campo escondía las
 * instrucciones de formato justo en el momento en que el usuario más las necesita, que es cuando
 * se equivocó. "Sin guiones, 11 dígitos" no deja de ser cierto porque el CUIT esté mal; es
 * exactamente lo que hay que volver a leer. Ahora el error manda el estado, el color y el
 * `role="alert"`, y la ayuda se sigue dibujando arriba, en gris. Sin error `description` es
 * `undefined` y se dibuja uno solo: ninguna ayuda se duplica.
 *
 * `invalid={false}` NO apaga un error que se está mostrando: dejaría el mensaje en gris y sin alerta,
 * que es el agujero que esta prop cierra. Un error que React no pinta (`true`, `""`, `null`) no marca
 * nada, y eso lo decide `present`, no una regla nueva.
 */
export const resolveFieldMessage = (
  error: ReactNode,
  help: ReactNode,
  invalid: boolean | undefined,
  status: KapiFieldStatus | undefined
): {
  message: ReactNode;
  description: ReactNode;
  invalid: boolean | undefined;
  status: KapiFieldVisualStatus | undefined;
} =>
  present(error)
    ? { message: error, description: help, ...resolveValidation(true, status) }
    : { message: help, description: undefined, ...resolveValidation(invalid, status) };

/**
 * Dónde se dibuja cada línea del campo. La que se mueve con `helpPosition` es la AYUDA (el texto de
 * `help`); el motivo del rechazo (`error`) queda siempre bajo el control, pegado a lo que hay que
 * corregir. Sin error, la línea única es la ayuda (con su estado) y sigue a `helpPosition`.
 */
export const fieldMessagePlacement = (
  hasError: boolean,
  helpPosition: KapiFieldHelpPosition | undefined
): { description: KapiFieldHelpPosition; message: KapiFieldHelpPosition } => {
  const help = helpPosition ?? "below";
  return { description: help, message: hasError ? "below" : help };
};

/**
 * Rol de la línea de mensaje: un error interrumpe (`alert`) salvo que el formulario ya lo anuncie por
 * otro lado (`errorAnnounce={false}`, con un `KapiErrorSummary`), donde una alerta por campo repite
 * lo mismo tantas veces como errores haya.
 */
export const fieldMessageRole = (
  status: KapiFieldVisualStatus | undefined,
  errorAnnounce: boolean | undefined
): "alert" | undefined => (status === "err" && errorAnnounce !== false ? "alert" : undefined);

/**
 * Clase de `labelSize` en la raíz del campo: `<raíz>--label-<paso>`. Única fuente para el campo y
 * para el grupo, que pasan cada uno la clase de su raíz. Sin `labelSize` no hay clase, y el campo
 * se dibuja como siempre; `md` lleva la suya, que ninguna hoja pinta (es el aspecto base).
 */
export const fieldLabelSizeClass = (root: string, labelSize: KapiSize | undefined): string | undefined =>
  labelSize === undefined ? undefined : `${root}--label-${labelSize}`;
