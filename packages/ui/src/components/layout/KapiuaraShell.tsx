import { useState, type HTMLAttributes, type ReactNode } from "react";
import { useGlobalRightClick } from "../../hooks/useGlobalRightClick";
import { KapiuaraThemeContext, themeRootStyle, useKapiuaraThemeState } from "../../hooks/useKapiuaraTheme";
import { KapiuaraContextMenu, type KapiuaraMenuItem } from "../overlays/KapiuaraContextMenu";
import { joinClasses } from "../rootProps";

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van a la raíz `.kapiuara-suave`. `data-theme`/`data-motion`
 * son propios y las variables del tema (`--kapiuara-font`, `--kapiuara-primary`) ganan sobre `style`.
 */
export type KapiuaraShellProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Navegación principal (típicamente `<KapiuaraRail />`). OPCIONAL. */
  rail?: ReactNode;
  /** Panel contextual (típicamente `<KapiuaraContextSlot />`). OPCIONAL. */
  panel?: ReactNode;
  /** Contenido de la página; va dentro de `<main class="kapiuara-content">` (el que scrollea). */
  children?: ReactNode;
  /** Ítems del menú del sistema (doble click derecho). Sin ítems no se abre menú. */
  contextMenuItems?: KapiuaraMenuItem[];
  /** Mecánica global de click derecho (drag-scroll + supresión del menú nativo). */
  rightClick?: boolean;
  /** Monta acá toasts, tours, modales globales: viven DENTRO de `.kapiuara-suave` (heredan tokens). */
  overlays?: ReactNode;
  /** Clase extra del `<main>` que envuelve el contenido. */
  contentClassName?: string;
  /**
   * Namespace de las preferencias guardadas (tema, acento, fuente, movimiento). Default `kapiuara`
   * (`kapiuara:theme`…). Dos apps Suave en el mismo origen pasan uno distinto para no pisarse.
   */
  storageNamespace?: string;
};

/**
 * Marco de la app Suave. Es la raíz `.kapiuara-suave` (tokens, tema, fuente) y compone:
 *
 *   [rail?] [panel?] <main.kapiuara-content>
 *
 * Rail y panel son opcionales e independientes: el contenido no depende de ninguno.
 *
 *   // con rail + panel
 *   <KapiuaraShell rail={<KapiuaraRail items={…} />} panel={<KapiuaraContextSlot title="Módulo">…</KapiuaraContextSlot>}>…</KapiuaraShell>
 *   // sin rail (otra navegación, p. ej. tabs arriba o router propio)
 *   <KapiuaraShell><MiTopNav /><Pagina /></KapiuaraShell>
 */
export const KapiuaraShell = ({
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
}: KapiuaraShellProps) => {
  const themeState = useKapiuaraThemeState({ namespace: storageNamespace });
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  useGlobalRightClick({
    enabled: rightClick,
    onMenu: contextMenuItems?.length ? (x, y) => setMenu({ x, y }) : undefined
  });

  return (
    <KapiuaraThemeContext.Provider value={themeState}>
      <div
        {...rest}
        className={joinClasses("kapiuara-suave", className)}
        data-theme={themeState.theme}
        data-motion={themeState.motion === "reduced" ? "reduced" : undefined}
        style={{ ...style, ...themeRootStyle(themeState) }}
      >
        {rail}
        {panel}
        <main className={`kapiuara-content${contentClassName ? ` ${contentClassName}` : ""}`}>
          {children}
        </main>
        {overlays}
        {menu && contextMenuItems && (
          <KapiuaraContextMenu
            open
            x={menu.x}
            y={menu.y}
            items={contextMenuItems}
            onClose={() => setMenu(null)}
          />
        )}
      </div>
    </KapiuaraThemeContext.Provider>
  );
};
