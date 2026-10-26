import { useMemo, useState, type HTMLAttributes, type ReactNode } from "react";
import { useGlobalRightClick } from "../../hooks/useGlobalRightClick";
import { KapiThemeContext, themeRootStyle, useKapiThemeState } from "../../hooks/useKapiTheme";
import type { KapiThemeColors } from "../../hooks/themeDeriveLogic";
import { KapiContextMenu, type KapiMenuItem } from "../overlays/KapiContextMenu";
import { joinClasses } from "../rootProps";

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van a la raíz `.kapi`. `data-theme`/`data-motion`
 * son propios y las variables del tema (`--kapi-font`, `--kapi-primary`…) ganan sobre `style`.
 */
export type KapiShellProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Navegación principal (típicamente `<KapiRail />`). OPCIONAL. */
  rail?: ReactNode;
  /** Panel contextual (típicamente `<KapiContextSlot />`). OPCIONAL. */
  panel?: ReactNode;
  /** Contenido de la página; va dentro de `<main class="kapi-content">` (el que scrollea). */
  children?: ReactNode;
  /** Ítems del menú del sistema (doble click derecho). Sin ítems no se abre menú. */
  contextMenuItems?: KapiMenuItem[];
  /** Mecánica global de click derecho (drag-scroll + supresión del menú nativo). */
  rightClick?: boolean;
  /** Monta acá toasts, tours, modales globales: viven DENTRO de `.kapi` (heredan tokens). */
  overlays?: ReactNode;
  /** Clase extra del `<main>` que envuelve el contenido. */
  contentClassName?: string;
  /**
   * Namespace de las preferencias guardadas (tema, acento, fuente, movimiento). Default `kapi`
   * (`kapi:theme`…). Dos apps del design system en el mismo origen pasan uno distinto para no pisarse.
   */
  storageNamespace?: string;
  /**
   * Tema de marca: los colores de la identidad del producto (`primary`, `bg`, `ink`…). Es la base;
   * el acento y lo que la persona personalizó se aplican encima, color por color. Se deriva sobre
   * el tema claro u oscuro que se ve.
   */
  brandTheme?: KapiThemeColors | undefined;
};

/**
 * Marco de la app. Es la raíz `.kapi` (tokens, tema, fuente) y compone:
 *
 *   [rail?] [panel?] <main.kapi-content>
 *
 * Rail y panel son opcionales e independientes: el contenido no depende de ninguno.
 *
 *   // con rail + panel
 *   <KapiShell rail={<KapiRail items={…} />} panel={<KapiContextSlot title="Módulo">…</KapiContextSlot>}>…</KapiShell>
 *   // sin rail (otra navegación, p. ej. tabs arriba o router propio)
 *   <KapiShell><MiTopNav /><Pagina /></KapiShell>
 */
export const KapiShell = ({
  rail,
  panel,
  children,
  contextMenuItems,
  rightClick = true,
  overlays,
  className,
  contentClassName = "",
  storageNamespace,
  brandTheme,
  style,
  ...rest
}: KapiShellProps) => {
  const themeState = useKapiThemeState({ namespace: storageNamespace });
  // Memoizado: derivar el tema recorre varios colores y el objeto de style es nuevo si no.
  const rootStyle = useMemo(() => themeRootStyle(themeState, brandTheme), [themeState, brandTheme]);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  useGlobalRightClick({
    enabled: rightClick,
    onMenu: contextMenuItems?.length ? (x, y) => setMenu({ x, y }) : undefined
  });

  return (
    <KapiThemeContext.Provider value={themeState}>
      <div
        {...rest}
        className={joinClasses("kapi", className)}
        data-theme={themeState.theme}
        data-motion={themeState.motion === "reduced" ? "reduced" : undefined}
        style={{ ...style, ...rootStyle }}
      >
        {rail}
        {panel}
        {/* `tabIndex` a propósito: este `main` es el que scrollea, y la cáscara no sabe si el
            consumidor pone algo enfocable adentro. Sin él un teclado no puede recorrer el contenido
            (WCAG 2.1.1). Cuesta una parada de tabulación por página, que además sirve de destino de
            salto. */}
        <main className={`kapi-content${contentClassName ? ` ${contentClassName}` : ""}`} tabIndex={0}>
          {children}
        </main>
        {overlays}
        {menu && contextMenuItems && (
          <KapiContextMenu
            open
            x={menu.x}
            y={menu.y}
            items={contextMenuItems}
            onClose={() => setMenu(null)}
          />
        )}
      </div>
    </KapiThemeContext.Provider>
  );
};
