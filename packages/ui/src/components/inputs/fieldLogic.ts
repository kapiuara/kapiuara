import type { AriaAttributes, Ref } from "react";

/** Lo que un `KapiuaraField` le pasa al control que tiene adentro. */
export type KapiuaraFieldContextValue = {
  controlId: string;
  labelId?: string | undefined;
  helpId?: string | undefined;
  required: boolean;
  invalid: boolean;
};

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
}): { controlId: string; labelId: string; helpId?: string } => {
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
  ctx: KapiuaraFieldContextValue | null,
  own: {
    id?: string | undefined;
    describedBy?: string | undefined;
    invalid?: boolean | undefined;
    required?: boolean | undefined;
    labelable?: boolean | undefined;
    ariaLabel?: string | undefined;
  }
) => ({
  id: own.id ?? ctx?.controlId,
  "aria-describedby": joinIds(ctx?.helpId, own.describedBy),
  "aria-invalid": (own.invalid ?? ctx?.invalid) ? (true as const) : undefined,
  "aria-required": (own.required ?? ctx?.required) ? (true as const) : undefined,
  "aria-labelledby": own.labelable === false && !own.ariaLabel ? ctx?.labelId : undefined
});

/**
 * Atributos de campo de un control nativo (checkbox, switch, radio, range): los `aria-*` propios ganan,
 * después `invalid`/`required` y por último el `KapiuaraField`. Con `takeId: false` no toma el id del campo:
 * los radios de un grupo comparten el campo y no pueden repetir id (se nombran con su propio texto).
 */
export const nativeFieldProps = (
  ctx: KapiuaraFieldContextValue | null,
  own: {
    id?: string | undefined;
    describedBy?: string | undefined;
    invalid?: boolean | undefined;
    required?: boolean | undefined;
    ariaInvalid?: AriaAttributes["aria-invalid"] | undefined;
    ariaRequired?: AriaAttributes["aria-required"] | undefined;
    takeId?: boolean | undefined;
  }
) => {
  const base = fieldControlProps(ctx, {
    id: own.id,
    describedBy: own.describedBy,
    invalid: own.invalid,
    required: own.required
  });
  return {
    id: own.takeId === false ? own.id : base.id,
    "aria-describedby": base["aria-describedby"],
    "aria-invalid": own.ariaInvalid ?? base["aria-invalid"],
    "aria-required": own.ariaRequired ?? base["aria-required"]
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
