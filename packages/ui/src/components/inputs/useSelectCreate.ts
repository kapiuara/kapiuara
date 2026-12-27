import { useEffect, useRef, useState } from "react";
import type { KapiSelectOption, KapiSelectPrimitive } from "./selectLogic";

export type UseSelectCreateResult = {
  /** Hay una promesa de `onCreate` en curso: no se puede crear otra. */
  creating: boolean;
  /** El último intento se rechazó (se muestra `createError`; lo tipeado se conserva). */
  failed: boolean;
  /** Llama a `onCreate(text)`; ignora la llamada mientras otra está en curso. */
  create: (text: string) => void;
  /** Olvida el error (al tipear de nuevo). */
  resetError: () => void;
};

/**
 * La fila "Crear “texto”" del select. `onCreate` puede devolver la opción, nada, o una promesa de
 * cualquiera de las dos; cuando termina bien llama a `onSettled(created, text)`, siempre con la
 * versión del último render (el select lee ahí el valor y la búsqueda de ese momento). Cerrar el
 * menú (`open` en `false`) olvida el error.
 */
export const useSelectCreate = <T>({
  onCreate,
  onSettled,
  open
}: {
  onCreate:
    | ((
        text: string
      ) =>
        | KapiSelectOption<T, KapiSelectPrimitive>
        | void
        | Promise<KapiSelectOption<T, KapiSelectPrimitive> | void>)
    | undefined;
  onSettled: (created: KapiSelectOption<T, KapiSelectPrimitive> | void, text: string) => void;
  open: boolean;
}): UseSelectCreateResult => {
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);
  const [failed, setFailed] = useState(false);

  const settled = useRef(onSettled);
  useEffect(() => {
    settled.current = onSettled;
  });

  useEffect(() => {
    if (!open) setFailed(false);
  }, [open]);

  const create = (text: string) => {
    if (creatingRef.current) return;
    setFailed(false);
    const result = onCreate?.(text);
    if (!(result instanceof Promise)) {
      settled.current(result, text);
      return;
    }
    creatingRef.current = true;
    setCreating(true);
    const done = () => {
      creatingRef.current = false;
      setCreating(false);
    };
    result.then(
      (created) => {
        done();
        settled.current(created, text);
      },
      (reason: unknown) => {
        done();
        setFailed(true);
        // Se muestra `createError`; el motivo va a la consola para que la falla siga siendo observable.
        console.error(reason);
      }
    );
  };

  return { creating, failed, create, resetError: () => setFailed(false) };
};
