import type { ActiveDirection } from "./selectLogic";

/** Lo que el teclado necesita saber del select en el momento de la tecla. */
export type SelectKeyState = {
  open: boolean;
  searchable: boolean;
  multiple: boolean;
  query: string;
  /** Cuántos valores hay elegidos (Backspace quita el último en modo múltiple). */
  valueCount: number;
  /** Select simple con `clearable`: Backspace / Delete con la búsqueda vacía limpian el valor. */
  clearable?: boolean | undefined;
};

/** Qué hacer con una tecla. El componente lo ejecuta; esta tabla solo decide. */
export type SelectKeyIntent =
  | { type: "open"; edge: "selected" | "last" }
  | { type: "move"; to: ActiveDirection }
  | { type: "choose" }
  | { type: "close" }
  | { type: "removeLast" }
  | { type: "clear" }
  | { type: "typeahead"; key: string };

/** Intención + si hay que frenar el comportamiento nativo (`prevent`) o la propagación (`stop`). */
export type SelectKeyAction = { intent: SelectKeyIntent; prevent: boolean; stop?: true | undefined };

type KeyLike = { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean };

const act = (intent: SelectKeyIntent, prevent = true): SelectKeyAction => ({ intent, prevent });

/**
 * Teclado del combobox (WAI-ARIA "select-only" y "with list autocomplete"). `null` = la tecla no es
 * del select y sigue su curso (tipear en el buscador, Enter que envía el formulario, Tab cerrado…).
 */
export const selectKeyAction = (event: KeyLike, state: SelectKeyState): SelectKeyAction | null => {
  const { open, searchable, multiple, query, valueCount } = state;
  switch (event.key) {
    case "ArrowDown":
      return act(open ? { type: "move", to: "next" } : { type: "open", edge: "selected" });
    case "ArrowUp":
      return act(open ? { type: "move", to: "prev" } : { type: "open", edge: "last" });
    case "Home":
    case "End":
      return open ? act({ type: "move", to: event.key === "Home" ? "first" : "last" }) : null;
    case "Enter":
      if (open) return act({ type: "choose" });
      return searchable ? null : act({ type: "open", edge: "selected" });
    case " ":
      // En el buscador la barra espaciadora es un carácter más.
      if (searchable) return null;
      return act(open ? { type: "choose" } : { type: "open", edge: "selected" });
    case "Escape":
      // Sin propagarse: un Escape que cierra el menú no cierra también el modal que lo contiene.
      return open ? { intent: { type: "close" }, prevent: true, stop: true } : null;
    case "Tab":
      // Sin preventDefault: el foco sale naturalmente; solo se cierra.
      return open ? act({ type: "close" }, false) : null;
    case "Backspace":
    case "Delete":
      if (query !== "" || valueCount === 0) return null;
      // El botón de limpiar no está en el orden de tabulación: ésta es su versión de teclado.
      if (!multiple) return state.clearable ? act({ type: "clear" }) : null;
      return event.key === "Backspace" ? act({ type: "removeLast" }) : null;
    default: {
      const printable = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
      return !searchable && printable ? act({ type: "typeahead", key: event.key }) : null;
    }
  }
};
