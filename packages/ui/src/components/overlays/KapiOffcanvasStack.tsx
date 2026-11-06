import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode
} from "react";
import { KapiOffcanvas, type KapiOffcanvasProps } from "./KapiOffcanvas";
import { panelsReducer, topOpenId, type PanelEntry, type PanelsAction } from "./offcanvasStack";

/** Handle que recibe el contenido de un panel (render-prop) o `useKapiOffcanvasPanel()`. */
export type KapiOffcanvasPanelApi = {
  id: string;
  /** Posición en la pila (0 = primer panel). */
  level: number;
  /** Cierra ESTE panel (y los que estén encima de él). */
  close: () => void;
  /** Abre otro panel encima de éste. Devuelve su id. */
  push: (config: KapiOffcanvasPanelConfig) => string;
};

export type KapiOffcanvasPanelConfig = Omit<
  KapiOffcanvasProps,
  "open" | "onClose" | "children" | "onExited"
> & {
  /** Contenido: nodo, o función que recibe el handle del panel (para `close` / `push`). */
  content?: ReactNode | ((panel: KapiOffcanvasPanelApi) => ReactNode);
  /** Se invoca al pedir el cierre; devolver `false` lo cancela (ej. cambios sin guardar). */
  beforeClose?: (() => boolean | void) | undefined;
  /** Se invoca cuando el panel efectivamente se está cerrando. */
  onClose?: (() => void) | undefined;
  /** Se invoca al terminar la animación de salida. */
  onExited?: (() => void) | undefined;
};

export type KapiOffcanvasStackControls = {
  /** Abre un panel nuevo encima del último. Devuelve su id. */
  push: (config: KapiOffcanvasPanelConfig) => string;
  /** Cierra el panel `id` (y los de arriba). Sin id: el de más arriba. */
  close: (id?: string) => void;
  /** Cierra el panel de más arriba. */
  pop: () => void;
  /** Cierra todos (animan juntos). */
  closeAll: () => void;
  /** Cantidad de paneles abiertos. */
  size: number;
};

const StackContext = createContext<KapiOffcanvasStackControls | null>(null);
const PanelContext = createContext<KapiOffcanvasPanelApi | null>(null);

type Entry = PanelEntry<KapiOffcanvasPanelConfig>;
type Action = PanelsAction<KapiOffcanvasPanelConfig>;
const reducer = (state: readonly Entry[], action: Action) => panelsReducer(state, action);

/**
 * Un panel del stack con su handle. El handle (valor de `PanelContext`) se memoiza por panel: sólo
 * cambia si cambia su nivel, así que abrir o cerrar otros paneles (o un render del padre) no vuelve a
 * dibujar el contenido que lo lee con `useKapiOffcanvasPanel`.
 */
const StackPanel = ({
  entry,
  level,
  close,
  push,
  dispatch
}: {
  entry: Entry;
  level: number;
  close: (id?: string) => void;
  push: (config: KapiOffcanvasPanelConfig) => string;
  dispatch: Dispatch<Action>;
}) => {
  const { id } = entry;
  const panel = useMemo<KapiOffcanvasPanelApi>(
    () => ({ id, level, close: () => close(id), push }),
    [id, level, close, push]
  );
  const { content, beforeClose: _beforeClose, onClose: _onClose, onExited, ...props } = entry.config;
  return (
    <PanelContext.Provider value={panel}>
      <KapiOffcanvas
        {...props}
        open={entry.open}
        onClose={panel.close}
        onExited={() => {
          dispatch({ type: "remove", id });
          onExited?.();
        }}
      >
        {typeof content === "function" ? content(panel) : content}
      </KapiOffcanvas>
    </PanelContext.Provider>
  );
};

/**
 * Provider de paneles encadenados. Renderiza los paneles él mismo, por eso el
 * contenido puede usar los hooks de abajo para abrir más paneles encima.
 *
 * ```tsx
 * <KapiOffcanvasStack><App /></KapiOffcanvasStack>
 *
 * const stack = useKapiOffcanvasStack();
 * stack.push({
 *   title: "Ficha",
 *   content: ({ push }) => (
 *     <KapiButton onClick={() => push({ title: "Detalle", width: 420, content: <Detalle /> })}>Ver detalle</KapiButton>
 *   )
 * });
 * ```
 */
export const KapiOffcanvasStack = ({
  children
}: {
  /** Subárbol que puede abrir paneles con `useKapiOffcanvasStack`; los paneles se montan después de él. */
  children?: ReactNode;
}) => {
  const [panels, dispatch] = useReducer(reducer, [] as readonly Entry[]);
  const panelsRef = useRef(panels);
  useLayoutEffect(() => {
    panelsRef.current = panels;
  });
  const counter = useRef(0);

  const push = useCallback((config: KapiOffcanvasPanelConfig) => {
    counter.current += 1;
    const id = `kapi-offc-${counter.current}`;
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

  const api = useMemo<KapiOffcanvasStackControls>(
    () => ({ push, close, pop, closeAll, size }),
    [push, close, pop, closeAll, size]
  );

  return (
    <StackContext.Provider value={api}>
      {children}
      {panels.map((entry, level) => (
        <StackPanel
          key={entry.id}
          entry={entry}
          level={level}
          close={close}
          push={push}
          dispatch={dispatch}
        />
      ))}
    </StackContext.Provider>
  );
};

/** API imperativa del stack (`push`, `pop`, `close`, `closeAll`). Requiere `<KapiOffcanvasStack>`. */
export const useKapiOffcanvasStack = (): KapiOffcanvasStackControls => {
  const ctx = useContext(StackContext);
  if (!ctx) throw new Error("useKapiOffcanvasStack: falta <KapiOffcanvasStack> más arriba en el árbol.");
  return ctx;
};

/** Handle del panel que contiene al componente (para `close()` / `push()` desde adentro). */
export const useKapiOffcanvasPanel = (): KapiOffcanvasPanelApi => {
  const ctx = useContext(PanelContext);
  if (!ctx)
    throw new Error("useKapiOffcanvasPanel: sólo se puede usar dentro del contenido de un panel del stack.");
  return ctx;
};
