import { useCallback, useState, type SetStateAction } from "react";

/**
 * Estado "controlado si llega la prop, interno si no", la convención `x` / `defaultX` / `onXChange`.
 *
 * Con `value` distinto de `undefined` manda la prop: cambiar sólo avisa con `onChange` y el padre
 * decide. Sin `value`, el hook guarda el cambio y además avisa. `null` cuenta como valor controlado
 * (p. ej. «sin orden»), así que un padre puede fijar "nada" sin soltar el control.
 *
 * Devuelve `[valor, set, setSilently]`:
 * - `set(next)` guarda (si no está controlado) y avisa. Es estable mientras no cambien el modo
 *   (controlado o no) ni `onChange`, así que puede ir en las dependencias de un efecto.
 * - `setSilently(next | prev => next)` escribe sólo el estado interno, sin avisar, y no hace nada si
 *   está controlado. Es para limpiezas propias del componente que no son un cambio del usuario (p. ej.
 *   vaciar el borrador después de enviar); el updater sirve cuando se escribe tras una promesa.
 *
 * `S` (por defecto `V`) es lo que se puede escribir, cuando es más angosto que lo que se muestra: un
 * calendario muestra `Date | null` pero sólo elige `Date`, así `onChange` puede ser `(date: Date) => void`.
 *
 * Interno: no se exporta del paquete. Cada componente sigue declarando sus tres props.
 */
export const useControllableState = <V, S extends V = V>(
  value: V | undefined,
  defaultValue: V | (() => V),
  onChange?: ((next: S) => void) | undefined
): [V, (next: S) => void, (next: SetStateAction<V>) => void] => {
  const controlled = value !== undefined;
  const [inner, setInner] = useState<V>(defaultValue);
  const set = useCallback(
    (next: S) => {
      if (!controlled) setInner(next);
      onChange?.(next);
    },
    [controlled, onChange]
  );
  const setSilently = useCallback(
    (next: SetStateAction<V>) => {
      if (!controlled) setInner(next);
    },
    [controlled]
  );
  return [controlled ? value : inner, set, setSilently];
};
