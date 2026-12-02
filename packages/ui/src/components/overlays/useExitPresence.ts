import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { prefersReducedMotion } from "../../hooks/reducedMotion";
import { EXIT_SAFETY_MARGIN_MS, exitWaitMs, nextExitPhase, type ExitPhase } from "./exitPresenceLogic";
import { computedStyleOf } from "../../hooks/ownerDocument";

/**
 * Mantiene montado un overlay mientras anima su salida. Con `open` en false el componente sigue
 * renderizando (`closing` en true: que ponga `data-closing` y el CSS dispare la animación de salida)
 * hasta que `el` termina su animación/transición; recién ahí `present` pasa a false.
 *
 * La espera se deriva del CSS computado de `el` (nunca un número fijo). Sin movimiento (reduced-motion
 * del SO o `data-motion="reduced"`, o sin animación que esperar) cierra en el mismo commit, así que un
 * overlay sin animación se desmonta igual de rápido que antes. `ref` debe apuntar al elemento que anima.
 */
export const useExitPresence = (open: boolean, ref: RefObject<HTMLElement | null>) => {
  const [phase, setPhase] = useState<ExitPhase>(open ? "open" : "closed");
  const next = nextExitPhase(phase, open);
  if (next !== phase) setPhase(next);

  useLayoutEffect(() => {
    if (phase !== "closing") return undefined;
    const el = ref.current;
    if (!el || prefersReducedMotion(el)) {
      setPhase("closed");
      return undefined;
    }
    const ms = exitWaitMs(computedStyleOf(el));
    if (ms <= 0) {
      setPhase("closed");
      return undefined;
    }
    const done = () => setPhase("closed");
    // Solo el fin de la animación del propio elemento: las de sus hijos burbujean hasta acá.
    const onEnd = (e: Event) => {
      if (e.target === el) done();
    };
    el.addEventListener("animationend", onEnd);
    el.addEventListener("transitionend", onEnd);
    const timer = setTimeout(done, ms + EXIT_SAFETY_MARGIN_MS);
    return () => {
      el.removeEventListener("animationend", onEnd);
      el.removeEventListener("transitionend", onEnd);
      clearTimeout(timer);
    };
  }, [phase, ref]);

  return { present: next !== "closed", closing: next === "closing" };
};

/**
 * Lo último que el overlay mostró abierto, mientras sale. El padre suele limpiar el contenido al
 * cerrar (`{item && …}`, `title={item?.nombre}`), y con la salida animada el overlay sigue montado
 * unos milisegundos: si dibujara las props de ahora, se vaciaría en pleno fade. Con `closing` en
 * false devuelve `value` tal cual (y lo recuerda); en true, el último recordado. Reabrir toma las
 * props nuevas en el mismo render.
 */
export const useFrozenWhileClosing = <T>(value: T, closing: boolean): T => {
  const last = useRef(value);
  if (!closing) last.current = value;
  return closing ? last.current : value;
};
