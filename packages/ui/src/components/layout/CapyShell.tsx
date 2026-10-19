import { useState, type ReactNode } from "react";
import { useGlobalRightClick } from "../../hooks/useGlobalRightClick";
import { CapyThemeContext, themeRootStyle, useCapyThemeState } from "../../hooks/useCapyTheme";
import { CapyContextMenu, type CapyContextMenuItem } from "../overlays/CapyContextMenu";

export type CapyShellProps = {
  /** Navegación principal (típicamente `<CapyRail />`). OPCIONAL. */
  rail?: ReactNode;
  /** Panel contextual (típicamente `<CapyContextSlot />`). OPCIONAL. */
  panel?: ReactNode;
  /** Contenido de la página; va dentro de `<main class="capy-content">` (el que scrollea). */
  children?: ReactNode;
  /** Ítems del menú del sistema (doble click derecho). Sin ítems no se abre menú. */
  contextMenuItems?: CapyContextMenuItem[];
  /** Mecánica global de click derecho (drag-scroll + supresión del menú nativo). */
  rightClick?: boolean;
  /** Montá acá toasts, tours, modales globales: viven DENTRO de `.capy-suave` (heredan tokens). */
  overlays?: ReactNode;
  className?: string;
  contentClassName?: string;
  /**
   * Namespace de las preferencias guardadas (tema, acento, fuente, movimiento). Default `capy`
   * (`capy:theme`…). Dos apps Suave en el mismo origen pasan uno distinto para no pisarse.
   */
  storageNamespace?: string;
};

/**
 * Marco de la app Suave. Es la raíz `.capy-suave` (tokens, tema, fuente) y compone:
 *
 *   [rail?] [panel?] <main.capy-content>
 *
 * Rail y panel son opcionales e independientes: el contenido no depende de ninguno.
 *
 *   // con rail + panel
 *   <CapyShell rail={<CapyRail items={…} />} panel={<CapyContextSlot title="Módulo">…</CapyContextSlot>}>…</CapyShell>
 *   // sin rail (otra navegación, p. ej. tabs arriba o router propio)
 *   <CapyShell><MiTopNav /><Pagina /></CapyShell>
 */
export const CapyShell = ({
  rail,
  panel,
  children,
  contextMenuItems,
  rightClick = true,
  overlays,
  className = "",
  contentClassName = "",
  storageNamespace
}: CapyShellProps) => {
  const themeState = useCapyThemeState({ namespace: storageNamespace });
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  useGlobalRightClick({
    enabled: rightClick,
    onMenu: contextMenuItems?.length ? (x, y) => setMenu({ x, y }) : undefined
  });

  return (
    <CapyThemeContext.Provider value={themeState}>
      <div
        className={`capy-suave${className ? ` ${className}` : ""}`}
        data-theme={themeState.theme}
        data-motion={themeState.motion === "reduced" ? "reduced" : undefined}
        style={themeRootStyle(themeState)}
      >
        {rail}
        {panel}
        <main className={`capy-content${contentClassName ? ` ${contentClassName}` : ""}`}>{children}</main>
        {overlays}
        {menu && contextMenuItems && (
          <CapyContextMenu x={menu.x} y={menu.y} items={contextMenuItems} onClose={() => setMenu(null)} />
        )}
      </div>
    </CapyThemeContext.Provider>
  );
};

export default CapyShell;
