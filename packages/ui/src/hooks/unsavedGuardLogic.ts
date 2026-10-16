/**
 * Lógica pura del guard de "cambios sin guardar": una compuerta que convierte la
 * decisión del usuario (Quedarme / Descartar y salir) en una promesa. Sin React ni DOM.
 */
export type LeaveGate = {
  /** Si no hay cambios resuelve `true` ya; si los hay, abre la confirmación y espera. */
  request: (dirty: boolean) => Promise<boolean>;
  /** Resuelve la consulta pendiente (`true` = salir, `false` = quedarse). No-op si no hay. */
  settle: (leave: boolean) => void;
  /** ¿Hay una confirmación esperando respuesta? */
  isPending: () => boolean;
};

/**
 * Crea la compuerta. `onOpenChange(true)` se invoca al pedir confirmación y
 * `onOpenChange(false)` al resolverla. Pedidos concurrentes comparten la misma promesa.
 */
export const createLeaveGate = (onOpenChange: (open: boolean) => void): LeaveGate => {
  let pending: Promise<boolean> | null = null;
  let resolver: ((leave: boolean) => void) | null = null;

  return {
    request: (dirty) => {
      if (!dirty) return Promise.resolve(true);
      if (pending) return pending;
      pending = new Promise<boolean>((resolve) => {
        resolver = resolve;
      });
      onOpenChange(true);
      return pending;
    },
    settle: (leave) => {
      if (!resolver) return;
      const resolve = resolver;
      resolver = null;
      pending = null;
      onOpenChange(false);
      resolve(leave);
    },
    isPending: () => pending !== null
  };
};
