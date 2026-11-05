import { useState } from "react";

/**
 * Estado "controlado si llega la prop, interno si no", la convención `x` / `defaultX` / `onXChange`.
 *
 * Con `value` distinto de `undefined` manda la prop: cambiar sólo avisa con `onChange` y el padre
 * decide. Sin `value`, el hook guarda el cambio y además avisa. `null` cuenta como valor controlado
 * (p. ej. «sin orden»), así que un padre puede fijar "nada" sin soltar el control.
 *
 * Interno: no se exporta del paquete. Cada componente sigue declarando sus tres props.
 */
export const useControllableState = <V>(
  value: V | undefined,
  defaultValue: V | (() => V),
  onChange?: ((next: V) => void) | undefined
): [V, (next: V) => void] => {
  const controlled = value !== undefined;
  const [inner, setInner] = useState<V>(defaultValue);
  const set = (next: V) => {
    if (!controlled) setInner(next);
    onChange?.(next);
  };
  return [controlled ? value : inner, set];
};
