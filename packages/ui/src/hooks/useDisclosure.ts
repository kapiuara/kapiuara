import { useCallback, useMemo, useRef, useState } from "react";

/** Avisos opcionales de `useDisclosure`. */
export type UseDisclosureOptions = {
  /** Se llama cuando pasa de cerrado a abierto (no cuando ya estaba abierto). */
  onOpen?: (() => void) | undefined;
  /** Se llama cuando pasa de abierto a cerrado (no cuando ya estaba cerrado). */
  onClose?: (() => void) | undefined;
};

/** Las tres acciones de `useDisclosure`. La identidad es estable entre renders. */
export type UseDisclosureHandlers = {
  /** Abre. Si ya estaba abierto no hace nada ni avisa. */
  open: () => void;
  /** Cierra. Si ya estaba cerrado no hace nada ni avisa. */
  close: () => void;
  /** Alterna, y avisa el callback del lado al que va. */
  toggle: () => void;
};

/** Lo que devuelve `useDisclosure`: el estado y sus acciones. */
export type UseDisclosureResult = readonly [boolean, UseDisclosureHandlers];

/**
 * Estado booleano de apertura con acciones estables, para lo que se abre y se cierra desde la app:
 * un modal, un offcanvas, un panel, un menú.
 *
 * Es el patrón que ya escribe cada pantalla a mano (`const [open, setOpen] = useState(false)` más
 * tres callbacks), con dos cosas que a mano se olvidan: los handlers **no cambian de identidad**
 * entre renders —van como prop a componentes memoizados y como dependencia de efectos—, y
 * `onOpen` / `onClose` avisan **sólo cuando el estado cambia de verdad**, así un consumidor que
 * registra aperturas no cuenta de más.
 *
 * No reemplaza el contrato controlado de los componentes (`open` + `onClose`): esto es el estado
 * del lado de la app que alimenta esas props.
 *
 * @example
 * ```tsx
 * const [abierto, { open, close }] = useDisclosure();
 * <KapiButton onClick={open}>Ver</KapiButton>
 * <KapiModal open={abierto} onClose={close} title="Detalle">…</KapiModal>
 * ```
 */
export const useDisclosure = (
  initial = false,
  { onOpen, onClose }: UseDisclosureOptions = {}
): UseDisclosureResult => {
  const [opened, setOpened] = useState(initial);
  // Los callbacks se leen por ref para que cambiar su identidad no cambie la de los handlers: el
  // consumidor casi siempre pasa una flecha nueva en cada render, y sin esto la estabilidad sería
  // una promesa que se rompe en el primer uso real.
  const avisos = useRef({ onOpen, onClose });
  avisos.current = { onOpen, onClose };

  const open = useCallback(() => {
    setOpened((previo) => {
      if (previo) return previo;
      avisos.current.onOpen?.();
      return true;
    });
  }, []);

  const close = useCallback(() => {
    setOpened((previo) => {
      if (!previo) return previo;
      avisos.current.onClose?.();
      return false;
    });
  }, []);

  const toggle = useCallback(() => {
    setOpened((previo) => {
      if (previo) avisos.current.onClose?.();
      else avisos.current.onOpen?.();
      return !previo;
    });
  }, []);

  const handlers = useMemo(() => ({ open, close, toggle }), [open, close, toggle]);
  return [opened, handlers] as const;
};
