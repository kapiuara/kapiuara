import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode
} from "react";
import { CapyOffcanvas, type CapyOffcanvasProps } from "./CapyOffcanvas";
import { panelsReducer, topOpenId, type PanelEntry, type PanelsAction } from "./offcanvasStack";

/** Handle que recibe el contenido de un panel (render-prop) o `useCapyOffcanvasPanel()`. */
export type CapyOffcanvasPanelApi = {
  id: string;
  /** Posición en la pila (0 = primer panel). */
  level: number;
  /** Cierra ESTE panel (y los que estén encima de él). */
  close: () => void;
  /** Abre otro panel encima de éste. Devuelve su id. */
  push: (config: CapyOffcanvasPanelConfig) => string;
};

export type CapyOffcanvasPanelConfig = Omit<
  CapyOffcanvasProps,
  "open" | "onClose" | "children" | "onExited"
> & {
  /** Contenido: nodo, o función que recibe el handle del panel (para `close` / `push`). */
  content?: ReactNode | ((panel: CapyOffcanvasPanelApi) => ReactNode);
  /** Se invoca al pedir el cierre; devolver `false` lo cancela (ej. cambios sin guardar). */
  beforeClose?: () => boolean | void;
  /** Se invoca cuando el panel efectivamente se está cerrando. */
  onClose?: () => void;
  /** Se invoca al terminar la animación de salida. */
  onExited?: () => void;
};

export type CapyOffcanvasStackApi = {
  /** Abre un panel nuevo encima del último. Devuelve su id. */
  push: (config: CapyOffcanvasPanelConfig) => string;
  /** Cierra el panel `id` (y los de arriba). Sin id: el de más arriba. */
  close: (id?: string) => void;
  /** Cierra el panel de más arriba. */
  pop: () => void;
  /** Cierra todos (animan juntos). */
  closeAll: () => void;
  /** Cantidad de paneles abiertos. */
  size: number;
};

const StackContext = createContext<CapyOffcanvasStackApi | null>(null);
const PanelContext = createContext<CapyOffcanvasPanelApi | null>(null);

type Entry = PanelEntry<CapyOffcanvasPanelConfig>;
type Action = PanelsAction<CapyOffcanvasPanelConfig>;
const reducer = (state: readonly Entry[], action: Action) => panelsReducer(state, action);

/**
 * Provider de paneles encadenados. Renderiza los paneles él mismo, por eso el
 * contenido puede usar los hooks de abajo para abrir más paneles encima.
 *
 * ```tsx
 * <CapyOffcanvasStack><App /></CapyOffcanvasStack>
 *
 * const stack = useCapyOffcanvasStack();
 * stack.push({
 *   title: "Alumno",
 *   content: ({ push }) => (
 *     <CapyButton onClick={() => push({ title: "Notas", width: 420, content: <Notas /> })}>Ver notas</CapyButton>
 *   )
 * });
 * ```
 */
export const CapyOffcanvasStack = ({
  children
}: {
  /** Subárbol que puede abrir paneles con `useCapyOffcanvasStack`; los paneles se montan después de él. */
  children?: ReactNode;
}) => {
  const [panels, dispatch] = useReducer(reducer, [] as readonly Entry[]);
  const panelsRef = useRef(panels);
  useLayoutEffect(() => {
    panelsRef.current = panels;
  });
  const counter = useRef(0);

  const push = useCallback((config: CapyOffcanvasPanelConfig) => {
    counter.current += 1;
    const id = `capy-offc-${counter.current}`;
    dispatch({ type: "push", id, config });
    return id;
  }, []);

  const close = useCallback((id?: string) => {
    const current = panelsRef.current;
    const targetId = id ?? topOpenId(current);
    const index = current.findIndex((p) => p.id === targetId);
    if (index < 0 || !current[index]?.open) return;
    // Cerrar un panel cierra también todos los apilados por encima, y cada uno tiene su propio
    // beforeClose/onClose. Se consultan TODOS los afectados (top-down); si alguno veta, se aborta
    // el cierre completo (all-or-nothing) para no saltearse ningún guard de cambios sin guardar.
    const affected = current.filter((p, i) => i >= index && p.open);
    for (let i = affected.length - 1; i >= 0; i -= 1) {
      if (affected[i]?.config.beforeClose?.() === false) return;
    }
    dispatch({ type: "close", id: current[index].id });
    affected.forEach((p) => p.config.onClose?.());
  }, []);

  const closeAll = useCallback(() => {
    const open = panelsRef.current.filter((p) => p.open);
    if (open.length === 0) return;
    for (let i = open.length - 1; i >= 0; i -= 1) {
      if (open[i]?.config.beforeClose?.() === false) return;
    }
    dispatch({ type: "closeAll" });
    open.forEach((p) => p.config.onClose?.());
  }, []);
  const pop = useCallback(() => close(), [close]);
  const size = panels.filter((p) => p.open).length;

  const api = useMemo<CapyOffcanvasStackApi>(
    () => ({ push, close, pop, closeAll, size }),
    [push, close, pop, closeAll, size]
  );

  return (
    <StackContext.Provider value={api}>
      {children}
      {panels.map((entry, level) => {
        const { content, beforeClose: _beforeClose, onClose: _onClose, onExited, ...props } = entry.config;
        const panel: CapyOffcanvasPanelApi = { id: entry.id, level, close: () => close(entry.id), push };
        return (
          <PanelContext.Provider key={entry.id} value={panel}>
            <CapyOffcanvas
              {...props}
              open={entry.open}
              onClose={panel.close}
              onExited={() => {
                dispatch({ type: "remove", id: entry.id });
                onExited?.();
              }}
            >
              {typeof content === "function" ? content(panel) : content}
            </CapyOffcanvas>
          </PanelContext.Provider>
        );
      })}
    </StackContext.Provider>
  );
};

/** API imperativa del stack (`push`, `pop`, `close`, `closeAll`). Requiere `<CapyOffcanvasStack>`. */
export const useCapyOffcanvasStack = (): CapyOffcanvasStackApi => {
  const ctx = useContext(StackContext);
  if (!ctx) throw new Error("useCapyOffcanvasStack: falta <CapyOffcanvasStack> más arriba en el árbol.");
  return ctx;
};

/** Handle del panel que contiene al componente (para `close()` / `push()` desde adentro). */
export const useCapyOffcanvasPanel = (): CapyOffcanvasPanelApi => {
  const ctx = useContext(PanelContext);
  if (!ctx)
    throw new Error("useCapyOffcanvasPanel: sólo se puede usar dentro del contenido de un panel del stack.");
  return ctx;
};
