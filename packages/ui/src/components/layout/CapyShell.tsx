import { useState, type HTMLAttributes, type ReactNode } from "react";
import { useGlobalRightClick } from "../../hooks/useGlobalRightClick";
import { CapyThemeContext, themeRootStyle, useCapyThemeState } from "../../hooks/useCapyTheme";
import { CapyContextMenu, type CapyMenuItem } from "../overlays/CapyContextMenu";
import { joinClasses } from "../rootProps";

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van a la raíz `.capy-suave`. `data-theme`/`data-motion`
 * son propios y las variables del tema (`--capy-font`, `--capy-primary`) ganan sobre `style`.
 */
export type CapyShellProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Navegación principal (típicamente `<CapyRail />`). OPCIONAL. */
  rail?: ReactNode;
  /** Panel contextual (típicamente `<CapyContextSlot />`). OPCIONAL. */
  panel?: ReactNode;
  /** Contenido de la página; va dentro de `<main class="capy-content">` (el que scrollea). */
  children?: ReactNode;
  /** Ítems del menú del sistema (doble click derecho). Sin ítems no se abre menú. */
  contextMenuItems?: CapyMenuItem[];
  /** Mecánica global de click derecho (drag-scroll + supresión del menú nativo). */
  rightClick?: boolean;
  /** Monta acá toasts, tours, modales globales: viven DENTRO de `.capy-suave` (heredan tokens). */
  overlays?: ReactNode;
  /** Clase extra del `<main>` que envuelve el contenido. */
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
  className,
  contentClassName = "",
  storageNamespace,
  style,
  ...rest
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
        {...rest}
        className={joinClasses("capy-suave", className)}
        data-theme={themeState.theme}
        data-motion={themeState.motion === "reduced" ? "reduced" : undefined}
        style={{ ...style, ...themeRootStyle(themeState) }}
      >
        {rail}
        {panel}
        <main className={`capy-content${contentClassName ? ` ${contentClassName}` : ""}`}>{children}</main>
        {overlays}
        {menu && contextMenuItems && (
          <CapyContextMenu
            open
            x={menu.x}
            y={menu.y}
            items={contextMenuItems}
            onClose={() => setMenu(null)}
          />
        )}
      </div>
    </CapyThemeContext.Provider>
  );
};
