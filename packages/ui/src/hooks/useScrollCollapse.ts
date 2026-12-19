import { useCallback, useEffect, useRef, useState } from "react";
import {
  collapsedFromIntersection,
  isNonScrollingRoot,
  normalizeRootMargin,
  type ScrollCollapseOptions
} from "./scrollCollapseLogic";

export type ScrollCollapseResult = {
  collapsed: boolean;
  sentinelRef: (node: HTMLElement | null) => void;
};

/**
 * Observa un centinela ubicado al tope del contenido: cuando sale de vista,
 * `collapsed` pasa a true. `root` permite usar un contenedor con scroll.
 */
export const useScrollCollapse = ({
  root = null,
  rootMargin
}: ScrollCollapseOptions = {}): ScrollCollapseResult => {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const sentinelRef = useCallback((el: HTMLElement | null) => setNode(el), []);
  const margin = normalizeRootMargin(rootMargin);

  useEffect(() => {
    if (!node || typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        if (last) setCollapsed(collapsedFromIntersection(last.isIntersecting));
      },
      { root, rootMargin: margin }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, root, margin]);

  /* El observer acepta cualquier elemento como `root`: con uno que no scrollea no falla, calcula mal y en
     silencio. El caso real es el `<main>` de `KapiAppFrame layout="fixed"`, donde scrollea el documento. */
  const warned = useRef(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" || warned.current || !node || !root) return;
    if (!isNonScrollingRoot(window.getComputedStyle(root).overflowY)) return;
    warned.current = true;
    console.warn(
      "KapiPageHeader/useScrollCollapse: el contenedor de scroll indicado no scrollea (overflow-y: visible), " +
        "así que el colapso se calcula mal. Si scrollea el documento, no pases `scrollRoot`."
    );
  }, [node, root]);

  return { collapsed, sentinelRef };
};
