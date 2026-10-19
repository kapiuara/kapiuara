import type { Ref } from "react";

/** Lo que un `CapyField` le pasa al control que tiene adentro. */
export type CapyFieldContextValue = {
  controlId: string;
  labelId?: string;
  helpId?: string;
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
  htmlFor?: string;
  autoId: string;
  helpId?: string;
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
  ctx: CapyFieldContextValue | null,
  own: {
    id?: string;
    describedBy?: string;
    invalid?: boolean;
    required?: boolean;
    labelable?: boolean;
    ariaLabel?: string;
  }
) => ({
  id: own.id ?? ctx?.controlId,
  "aria-describedby": joinIds(ctx?.helpId, own.describedBy),
  "aria-invalid": (own.invalid ?? ctx?.invalid) ? (true as const) : undefined,
  "aria-required": (own.required ?? ctx?.required) ? (true as const) : undefined,
  "aria-labelledby": own.labelable === false && !own.ariaLabel ? ctx?.labelId : undefined
});

/** Asigna un nodo a una ref (función u objeto); sirve para combinar la ref propia con la del usuario. */
export const assignRef = <T>(ref: Ref<T> | undefined, node: T | null): void => {
  if (typeof ref === "function") ref(node);
  else if (ref) (ref as { current: T | null }).current = node;
};
