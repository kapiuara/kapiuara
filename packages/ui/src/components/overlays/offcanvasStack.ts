// Máquinas de estado PURAS del offcanvas apilable. Sin React ni DOM.
import { clamp } from "./dialogUtils";

/* ------------------------- registro de paneles abiertos ------------------- */
// Orden = orden de apertura. El z-order real lo resuelve el top-layer del
// <dialog>; este registro sólo sirve para calcular cuánto "empujar hacia atrás".

export type StackEntryState = "open" | "closing";
export type StackEntry = Readonly<{ id: string; state: StackEntryState }>;
export type StackState = readonly StackEntry[];

export type StackAction =
  | { type: "add"; id: string }
  | { type: "mark"; id: string; state: StackEntryState }
  | { type: "remove"; id: string };

export const EMPTY_STACK: StackState = [];

/** Idempotente: devuelve la MISMA referencia si la acción no cambia nada. */
export const stackReducer = (state: StackState, action: StackAction): StackState => {
  const index = state.findIndex((e) => e.id === action.id);
  switch (action.type) {
    case "add":
      return index >= 0 ? state : [...state, { id: action.id, state: "open" }];
    case "mark":
      if (index < 0 || state[index]?.state === action.state) return state;
      return state.map((e, i) => (i === index ? { ...e, state: action.state } : e));
    case "remove":
      return index < 0 ? state : state.filter((e) => e.id !== action.id);
  }
};

/** Cantidad de paneles ABIERTOS (no cerrándose) apilados por encima de `id`. */
export const depthOf = (state: StackState, id: string): number => {
  const index = state.findIndex((e) => e.id === id);
  if (index < 0) return 0;
  return state.slice(index + 1).filter((e) => e.state === "open").length;
};

/** Posición en la pila (0 = base). -1 si no está registrado. */
export const levelOf = (state: StackState, id: string): number => state.findIndex((e) => e.id === id);

export const DEFAULT_PUSH_RATIO = 0.04;
export const DEFAULT_PUSH_OFFSET = 16;
export const MIN_PUSH_SCALE = 0.8;
export const MAX_PUSH_RATIO = 0.2;

export type PushTransform = { scale: number; translateX: number };

/**
 * Cuánto se empuja un panel que tiene `depth` hijos abiertos encima:
 * escala `1 - depth * ratio` (con piso) y corrimiento a la izquierda de
 * `depth * offset` px (asoma como "carta" detrás del hijo).
 */
export const pushTransform = (
  depth: number,
  ratio: number = DEFAULT_PUSH_RATIO,
  offset: number = DEFAULT_PUSH_OFFSET
): PushTransform => {
  const d = Math.max(0, Math.floor(depth));
  if (d === 0) return { scale: 1, translateX: 0 };
  const r = clamp(Number.isFinite(ratio) ? ratio : DEFAULT_PUSH_RATIO, 0, MAX_PUSH_RATIO);
  const o = Math.max(0, Number.isFinite(offset) ? offset : DEFAULT_PUSH_OFFSET);
  const scale = Math.round(clamp(1 - d * r, MIN_PUSH_SCALE, 1) * 10000) / 10000;
  return { scale, translateX: o === 0 ? 0 : -d * o };
};

/** Store mínimo (compatible con useSyncExternalStore) sobre `stackReducer`. */
export const createStackStore = () => {
  let state: StackState = EMPTY_STACK;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: (): StackState => state,
    getServerSnapshot: (): StackState => EMPTY_STACK,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispatch: (action: StackAction) => {
      const next = stackReducer(state, action);
      if (next === state) return;
      state = next;
      listeners.forEach((l) => l());
    }
  };
};

/** Singleton compartido por todos los `KapiuaraOffcanvas` de la página. */
export const offcanvasStackStore = createStackStore();

/* ---------------------- ciclo de vida de UN panel (fases) ----------------- */
// unmounted → enter (montado, <dialog> abriéndose, data-state=closed)
//          → open   (data-state=open, transición de entrada)
//          → exit   (data-state=closed, esperando transitionend)
//          → unmounted

export type OffcanvasPhase = "unmounted" | "enter" | "open" | "exit";
export type OffcanvasPhaseEvent = "open" | "entered" | "close" | "exited";

export const phaseReducer = (phase: OffcanvasPhase, event: OffcanvasPhaseEvent): OffcanvasPhase => {
  switch (event) {
    case "open":
      if (phase === "unmounted") return "enter";
      if (phase === "exit") return "open"; // reabrir durante la salida: la transición se invierte sola
      return phase;
    case "entered":
      return phase === "enter" ? "open" : phase;
    case "close":
      if (phase === "enter") return "unmounted"; // nunca llegó a mostrarse
      return phase === "open" ? "exit" : phase;
    case "exited":
      return phase === "exit" ? "unmounted" : phase;
  }
};

/* ------------- paneles gestionados por el provider (API imperativa) ------- */

export type PanelEntry<T> = Readonly<{ id: string; open: boolean; config: T }>;

export type PanelsAction<T> =
  | { type: "push"; id: string; config: T }
  | { type: "close"; id: string }
  | { type: "closeAll" }
  | { type: "remove"; id: string };

export const panelsReducer = <T>(
  state: readonly PanelEntry<T>[],
  action: PanelsAction<T>
): readonly PanelEntry<T>[] => {
  switch (action.type) {
    case "push":
      return state.some((p) => p.id === action.id)
        ? state
        : [...state, { id: action.id, open: true, config: action.config }];
    case "close": {
      // Cerrar un panel cierra también todos los apilados por encima de él.
      const index = state.findIndex((p) => p.id === action.id);
      if (index < 0) return state;
      if (state.slice(index).every((p) => !p.open)) return state;
      return state.map((p, i) => (i >= index && p.open ? { ...p, open: false } : p));
    }
    case "closeAll":
      return state.every((p) => !p.open) ? state : state.map((p) => (p.open ? { ...p, open: false } : p));
    case "remove":
      return state.some((p) => p.id === action.id) ? state.filter((p) => p.id !== action.id) : state;
  }
};

/** Id del panel abierto más alto de la pila (el que cierra Escape / `pop`). */
export const topOpenId = <T>(state: readonly PanelEntry<T>[]): string | undefined =>
  [...state].reverse().find((p) => p.open)?.id;
