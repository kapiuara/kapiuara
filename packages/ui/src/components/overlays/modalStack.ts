/**
 * Registro interno de los `<dialog>` modales abiertos (los abre `useNativeDialog`), en orden de
 * apertura: el último es el de arriba en la top layer. Lo usan las capas que tienen que quedar
 * por encima de cualquier modal y seguir siendo interactivas (los toasts): `showModal()` deja
 * `inert` todo lo que no está dentro del modal de arriba, aunque se pinte encima.
 */
export type KapiModalStack = {
  /** Registra un modal recién abierto (queda arriba). Devuelve la liberación (idempotente). */
  push: (dialog: HTMLDialogElement) => () => void;
  /** Lo pasa arriba sin re-registrarlo (el navegador lo volvió a abrir: queda último en la top layer). */
  raise: (dialog: HTMLDialogElement) => void;
  /** El modal de arriba, o `null` si no hay ninguno abierto. */
  top: () => HTMLDialogElement | null;
  /** El modal de arriba de un documento (el principal o el de un iframe), o `null`. */
  topOf: (doc: Document) => HTMLDialogElement | null;
  /** Avisa en cada cambio del registro. Devuelve la baja. */
  subscribe: (listener: () => void) => () => void;
};

export const createModalStack = (): KapiModalStack => {
  let stack: HTMLDialogElement[] = [];
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  const without = (dialog: HTMLDialogElement) => stack.filter((d) => d !== dialog);

  return {
    push: (dialog) => {
      stack = [...without(dialog), dialog];
      emit();
      let released = false;
      return () => {
        if (released) return;
        released = true;
        stack = without(dialog);
        emit();
      };
    },
    raise: (dialog) => {
      if (!stack.includes(dialog)) return;
      stack = [...without(dialog), dialog];
      emit();
    },
    top: () => stack[stack.length - 1] ?? null,
    topOf: (doc) => stack.findLast((d) => d.ownerDocument === doc) ?? null,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
};

/** Registro compartido por todos los modales nativos del design system. */
export const modalStack = createModalStack();
