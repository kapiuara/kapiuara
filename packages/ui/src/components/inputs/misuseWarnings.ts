import { useEffect, useRef } from "react";

/*
 * Avisos de desarrollo para dos formas de usar mal un control que, hasta acá, no decían nada.
 *
 * Mismo molde que `useRowKeyWarning` (`components/data/`): lógica pura testeable, un aviso por
 * instancia y por problema, y nada en producción.
 */

/** El primer valor repetido de la lista, envuelto para distinguirlo de «no hay». */
export const firstDuplicate = (values: readonly unknown[]): { value: unknown } | null => {
  const seen = new Set<unknown>();
  for (const value of values) {
    if (seen.has(value)) return { value };
    seen.add(value);
  }
  return null;
};

/**
 * Aviso: dos opciones con el mismo valor.
 *
 * Medido en `KapiSelect` con dos opciones de valor `"x"`: las DOS quedan con `aria-selected="true"`,
 * así que un lector de pantalla anuncia dos opciones elegidas a la vez y elegir una no distingue
 * cuál. Nada más lo señalaba.
 *
 * Recibe los valores ya calculados (y memoizados por el componente) en vez de la lista y un
 * `valueOf`: así la dependencia del efecto es estable y no hay que desactivar `exhaustive-deps`.
 */
export const useDuplicateValueWarning = (name: string, values: readonly unknown[]) => {
  const warned = useRef(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" || warned.current) return;
    const dup = firstDuplicate(values);
    if (!dup) return;
    warned.current = true;
    console.warn(
      `${name}: hay dos opciones con el mismo valor (${JSON.stringify(dup.value)}). Las dos quedan ` +
        "marcadas como elegidas y no se puede distinguir cuál se eligió. Dales un valor propio."
    );
  }, [name, values]);
};

/** Lo que mira el aviso de control mudo. */
export type MutedControl = {
  /** `value` llegó definido: el estado es del consumidor. */
  controlled: boolean;
  /** Llegó un `onChange` (o el `onXChange` que corresponda). */
  hasOnChange: boolean;
  /** Pedir sólo lectura es explícito: ahí no se avisa. */
  readOnly?: boolean | undefined;
  /** Deshabilitado también es explícito. */
  disabled?: boolean | undefined;
};

/** `true` si el control quedó mudo sin que nadie lo haya pedido. */
export const isMuted = ({ controlled, hasOnChange, readOnly, disabled }: MutedControl): boolean =>
  controlled && !hasOnChange && !readOnly && !disabled;

/**
 * Aviso: `value` sin `onChange` deja el control mudo.
 *
 * Con `value` el estado es del consumidor, así que el componente no guarda nada: sin `onChange`
 * nadie se entera de lo que la persona elige y el control parece roto. Es la forma más común de
 * escribir mal un componente controlado, y no decía nada. `readOnly` y `disabled` son maneras
 * explícitas de pedir justamente eso, así que ahí no avisa.
 */
export const useMutedControlWarning = (name: string, control: MutedControl) => {
  const warned = useRef(false);
  const { controlled, hasOnChange, readOnly, disabled } = control;
  useEffect(() => {
    if (process.env.NODE_ENV === "production" || warned.current) return;
    if (!isMuted({ controlled, hasOnChange, readOnly, disabled })) return;
    warned.current = true;
    console.warn(
      `${name}: tiene \`value\` pero no \`onChange\`, así que no responde a lo que la persona elige. ` +
        "Pasa `onChange` para quedarte con el valor, `defaultValue` para que lo guarde el componente, " +
        "o `readOnly` si de verdad querés que no se pueda cambiar."
    );
  }, [name, controlled, hasOnChange, readOnly, disabled]);
};
