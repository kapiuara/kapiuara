import { useCallback, useEffect, useState } from "react";
import {
  collapsedFromIntersection,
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

  return { collapsed, sentinelRef };
};
