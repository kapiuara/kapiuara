import type { ReactNode } from "react";

/**
 * Lógica pura de `useFieldErrors`: cuándo se muestra el error de un campo (recién después de
 * tocarlo o de intentar enviar) y qué props le llegan al control.
 */

/** Errores por campo: texto o nodo = error; `null`/`undefined`/`false`/`""` = sin error. */
export type KapiFieldErrors<Name extends string = string> = Partial<Record<Name, ReactNode>>;

/** Campos tocados (perdieron el foco al menos una vez). */
export type KapiTouchedFields<Name extends string = string> = Partial<Record<Name, true>>;

/** Un valor cuenta como error salvo `null`, `undefined`, `false` y el texto vacío. */
export const hasFieldError = (error: ReactNode): boolean =>
  error !== null && error !== undefined && error !== false && error !== "";

/** Algún campo tiene error, se haya tocado o no. */
export const hasFieldErrors = (errors: KapiFieldErrors): boolean =>
  Object.values<ReactNode>(errors).some(hasFieldError);

/** El error del campo si corresponde mostrarlo (tocado o enviado); si no, `undefined`. */
export const visibleFieldError = (
  error: ReactNode,
  state: { touched: boolean; submitted: boolean }
): ReactNode | undefined => (hasFieldError(error) && (state.touched || state.submitted) ? error : undefined);

/** Marca el campo tocado; devuelve el mismo objeto si ya lo estaba (así no hay re-render). */
export const touchField = <Name extends string>(
  touched: KapiTouchedFields<Name>,
  name: Name
): KapiTouchedFields<Name> => (touched[name] ? touched : { ...touched, [name]: true });

/**
 * Props de validación para un control o un `KapiField`: con error visible, `invalid` y el error como
 * `help`; sin él, la ayuda propia. Un error `true` (sin texto) marca inválido y deja la ayuda propia.
 */
export const fieldErrorProps = (
  visible: ReactNode | undefined,
  help: ReactNode | undefined
): { invalid: boolean; help: ReactNode | undefined } => {
  if (!hasFieldError(visible)) return { invalid: false, help };
  return { invalid: true, help: typeof visible === "boolean" ? help : visible };
};

/**
 * El blur sale del campo: el foco no fue a otra parte del mismo elemento. Sobre un contenedor
 * (`KapiField`, un rango de fechas) moverse entre sus controles no cuenta como salir.
 */
export const blurLeavesField = (
  currentTarget: { contains: (other: Node | null) => boolean },
  relatedTarget: EventTarget | null
): boolean => {
  // Sin destino (el foco se fue de la página o a nada) o un destino que no es un nodo: salió.
  if (relatedTarget === null || typeof (relatedTarget as Partial<Node>).nodeType !== "number") return true;
  return !currentTarget.contains(relatedTarget as Node);
};
