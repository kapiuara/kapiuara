import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** Tarea que puede devolver una promesa; recibe una señal que se aborta si el componente se desmonta. */
export type KapiAsyncTask = (signal: AbortSignal) => unknown;

/** Lo que devuelve `useAsyncTasks`. */
export type UseAsyncTasksResult = {
  /** Corre la tarea `key` si no está pendiente (un segundo click mientras corre no hace nada). */
  run: (key: string, task: KapiAsyncTask) => void;
  /** Si la tarea `key` sigue corriendo (para el spinner y `aria-busy` del botón). */
  isPending: (key: string) => boolean;
};

const isAbort = (reason: unknown) => reason instanceof DOMException && reason.name === "AbortError";

/**
 * Corre acciones async por clave (botones de una barra, ítems de un menú): marca cada una como
 * pendiente mientras su promesa no termina, evita el doble disparo y aborta las que siguen corriendo
 * al desmontar. Si una falla, se libera y el error va a la consola (un `AbortError` no se reporta).
 *
 * @example
 * const tasks = useAsyncTasks();
 * <KapiButton loading={tasks.isPending("pdf")} onClick={() => tasks.run("pdf", (signal) => exportar(signal))} />
 */
export const useAsyncTasks = (): UseAsyncTasksResult => {
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set());
  const running = useRef(new Map<string, AbortController>());
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const map = running.current;
    return () => {
      mounted.current = false;
      map.forEach((controller) => controller.abort());
      map.clear();
    };
  }, []);

  const settle = useCallback((key: string, controller: AbortController) => {
    if (running.current.get(key) === controller) running.current.delete(key);
    if (!mounted.current) return;
    setPending((prev) => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  }, []);

  const run = useCallback(
    (key: string, task: KapiAsyncTask) => {
      if (running.current.has(key)) return;
      const controller = new AbortController();
      let result: unknown;
      try {
        result = task(controller.signal);
      } catch (reason) {
        console.error(reason);
        return;
      }
      // Cualquier "thenable" cuenta como async (no solo `Promise` nativa); el resto termina al instante.
      if (typeof (result as PromiseLike<unknown> | null)?.then !== "function") return;
      running.current.set(key, controller);
      setPending((prev) => new Set(prev).add(key));
      Promise.resolve(result).then(
        () => settle(key, controller),
        (reason: unknown) => {
          if (!isAbort(reason) && !controller.signal.aborted) console.error(reason);
          settle(key, controller);
        }
      );
    },
    [settle]
  );

  return useMemo(() => ({ run, isPending: (key: string) => pending.has(key) }), [run, pending]);
};
