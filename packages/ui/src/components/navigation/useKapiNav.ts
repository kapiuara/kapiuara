import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useHydrated } from "../../hooks/useHydrated";
import { SHELL_MOBILE_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import type { KapiNavPanelProps } from "./KapiNavPanel";
import type { KapiNavRailProps } from "./KapiNavRail";
import type { KapiNavNode } from "./navModel";
import { deriveNav, findNavPath, leafForRail, type KapiNavState } from "./navModelLogic";
import { defaultPanelOpen } from "./navPanelOpen";

/**
 * Memoria de la sesión: por cada ítem del rail, la última hoja visitada bajo él. Sólo en memoria (se
 * pierde al recargar: la URL ya dice dónde estás). Devuelve a qué hoja lleva un ítem del rail: la
 * recordada si sigue en el árbol bajo él, o su primera hoja.
 */
export const useNavMemory = <Id extends string>(
  tree: ReadonlyArray<KapiNavNode<Id>>,
  leafId: NoInfer<Id> | null | undefined
): ((railId: Id) => Id | null) => {
  const memory = useRef(new Map<string, Id>());
  useEffect(() => {
    if (leafId == null) return;
    const rail = findNavPath(tree, leafId)?.[0];
    if (rail) memory.current.set(rail.id, leafId);
  }, [tree, leafId]);
  return useCallback((railId: Id) => leafForRail(tree, railId, memory.current), [tree]);
};

export type UseKapiNavOptions<Id extends string = string> = {
  /** Árbol de navegación (ya filtrado por permisos si hace falta). */
  tree: ReadonlyArray<KapiNavNode<Id>>;
  /** Id actual, de la URL (o derivado con `matchNavId`). */
  currentId: NoInfer<Id> | null | undefined;
  /** Navegar a un id: lo llama el rail (con la hoja recordada) y el panel. */
  onNavigate: (id: Id) => void;
  /** En el celular, elegir un ítem del rail con hijos abre el panel (drawer). @default true */
  openOnRailSelect?: boolean | undefined;
  /**
   * Un `currentId` con hijos se resuelve a su primera hoja. Con `false` marca sólo el área (o abre el
   * grupo) sin ítem del panel activo, y las migas terminan ahí: para una ruta que la app manda al id
   * de su área porque no tiene ítem propio. @default true
   */
  resolveToLeaf?: boolean | undefined;
};

export type UseKapiNavResult<Id extends string = string> = {
  /** Todo lo derivado del id actual: rail, panel, grupos abiertos, hoja y migas. */
  state: KapiNavState<KapiNavNode<Id>>;
  /** Props para `<KapiNavRail {...nav.rail} />`. */
  rail: Pick<KapiNavRailProps<Id>, "tree" | "currentId" | "onSelect" | "resolveToLeaf">;
  /** Props para `<KapiNavPanel {...nav.panel} />`. */
  panel: Pick<
    KapiNavPanelProps<Id>,
    "tree" | "currentId" | "onSelect" | "open" | "onOpenChange" | "resolveToLeaf"
  >;
};

/**
 * Cablea `KapiNavRail` y `KapiNavPanel` sobre un solo árbol: el rail lleva a la última hoja visitada
 * de cada ítem (o a la primera) y en el celular abre el panel; el panel navega y se cierra solo.
 *
 *   const nav = useKapiNav({ tree, currentId: id, onNavigate: navigate });
 *   <KapiShell rail={<KapiNavRail {...nav.rail} />} panel={<KapiNavPanel {...nav.panel} />}>…</KapiShell>
 */
export const useKapiNav = <Id extends string>({
  tree,
  currentId,
  onNavigate,
  openOnRailSelect = true,
  resolveToLeaf = true
}: UseKapiNavOptions<Id>): UseKapiNavResult<Id> => {
  const state = useMemo(
    () => deriveNav(tree, currentId, { resolveToLeaf }),
    [tree, currentId, resolveToLeaf]
  );
  const leafFor = useNavMemory(tree, state.leafId);
  const mobile = useMediaQuery(SHELL_MOBILE_QUERY);
  const hydrated = useHydrated();
  const [panelOpen, setPanelOpen] = useState(() => defaultPanelOpen(hydrated));

  const onRailSelect = (railId: Id) => {
    const target = leafFor(railId);
    if (target !== null) onNavigate(target);
    const node = tree.find((n) => n.id === railId);
    if (mobile && openOnRailSelect && node?.children?.length) setPanelOpen(true);
  };

  return {
    state,
    rail: { tree, currentId, onSelect: onRailSelect, resolveToLeaf },
    panel: {
      tree,
      currentId,
      onSelect: onNavigate,
      open: panelOpen,
      onOpenChange: setPanelOpen,
      resolveToLeaf
    }
  };
};
