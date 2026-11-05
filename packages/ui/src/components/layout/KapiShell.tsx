import { useCallback, useMemo, useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { useGlobalRightClick } from "../../hooks/useGlobalRightClick";
import { KapiThemeContext, themeRootStyle, useKapiThemeState } from "../../hooks/useKapiTheme";
import { useKapiDir } from "../locale/KapiLocaleProvider";
import type { KapiThemeColors } from "../../hooks/themeDeriveLogic";
import { KapiContextMenu, type KapiMenuItem } from "../overlays/KapiContextMenu";
import { joinClasses } from "../rootProps";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { KapiReopenContext, type KapiReopenInfo } from "./reopenBus";
import "../navigation/navigation.css";

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van a la raíz `.kapi`. `data-theme`/`data-motion`
 * son propios y las variables del tema (`--kapi-font`, `--kapi-primary`…) ganan sobre `style`.
 */
export type KapiShellProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz del shell. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Navegación principal (típicamente `<KapiRail />`). OPCIONAL. */
  rail?: ReactNode;
  /** Panel contextual (típicamente `<KapiContextSlot />`). OPCIONAL. */
  panel?: ReactNode;
  /**
   * Panel contextual derecho (típicamente `<KapiContextSlot side="right" aria-label="…" />`). OPCIONAL. Pásale
   * `side="right"` al slot (la cáscara no puede, es tu componente) y un nombre accesible distinto del panel izquierdo.
   */
  panelRight?: ReactNode;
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
 *   [rail?] [panel?] <main.kapi-content> [panelRight?]
 *
 * Rail y paneles son opcionales e independientes: el contenido no depende de ninguno.
 *
 * Con `panelRight`, el `KapiContextSlot` que va ahí necesita `side="right"`: la cáscara no puede
 * ponérselo (es un componente tuyo) y sin eso el borde, los íconos de plegar y el drawer móvil
 * apuntan al lado equivocado. Con dos paneles, cada `<aside>` necesita un nombre accesible distinto
 * (`aria-label` o `labels.region`): los dos usan por defecto «Panel contextual», y dos landmarks con
 * el mismo nombre no se distinguen con un lector de pantalla.
 *
 *   // con rail + panel
 *   <KapiShell rail={<KapiRail items={…} />} panel={<KapiContextSlot title="Módulo">…</KapiContextSlot>}>…</KapiShell>
 *   // con panel a cada lado
 *   <KapiShell
 *     panel={<KapiContextSlot aria-label="Secciones" title="Módulo">…</KapiContextSlot>}
 *     panelRight={<KapiContextSlot side="right" aria-label="Detalle" title="Detalle">…</KapiContextSlot>}
 *   >…</KapiShell>
 *   // sin rail (otra navegación, p. ej. tabs arriba o router propio)
 *   <KapiShell><MiTopNav /><Pagina /></KapiShell>
 */
export const KapiShell = ({
  rail,
  panel,
  panelRight,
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
  // `dir` propio (passthrough) o el del `KapiLocaleProvider`; sin ninguno, no se escribe (LTR).
  const providerDir = useKapiDir();
  // Memoizado: derivar el tema recorre varios colores y el objeto de style es nuevo si no.
  const rootStyle = useMemo(() => themeRootStyle(themeState, brandTheme), [themeState, brandTheme]);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  useGlobalRightClick({
    enabled: rightClick,
    onMenu: contextMenuItems?.length ? (x, y) => setMenu({ x, y }) : undefined
  });

  /* El bus de «reabrir el panel» vive acá porque el panel y el contenido son ramas HERMANAS: el
     slot cuelga de `{panel}` y la cabecera de `<main>{children}</main>`, así que el único ancestro
     común es esta cáscara. Ver `reopenBus.ts` para por qué el botón se mudó a la cabecera. */
  const [reopenInfo, setReopenInfo] = useState<KapiReopenInfo | null>(null);
  const [reopenHosts, setReopenHosts] = useState(0);
  const addReopenHost = useCallback(() => {
    setReopenHosts((n) => n + 1);
    return () => setReopenHosts((n) => n - 1);
  }, []);
  const reopenBus = useMemo(
    () => ({ info: reopenInfo, publish: setReopenInfo, hosts: reopenHosts, addHost: addReopenHost }),
    [reopenInfo, reopenHosts, addReopenHost]
  );

  return (
    <KapiThemeContext.Provider value={themeState}>
      <KapiReopenContext.Provider value={reopenBus}>
        <div
          {...(providerDir ? { dir: providerDir } : {})}
          {...rest}
          className={joinClasses("kapi", className)}
          data-theme={themeState.theme}
          data-motion={themeState.motion === "reduced" ? "reduced" : undefined}
          style={{ ...style, ...rootStyle }}
          /* Con SSR, `kapiThemeScript()` pone `data-theme`/`data-motion` guardados ANTES de hidratar
             (sin flash): difieren del HTML del servidor a propósito. Sólo calla los atributos de esta
             raíz; el tema del cliente los vuelve a escribir apenas hidrata. */
          suppressHydrationWarning
        >
          {rail}
          {panel}
          {/* `tabIndex` a propósito: este `main` es el que scrollea, y la cáscara no sabe si el
            consumidor pone algo enfocable adentro. Sin él un teclado no puede recorrer el contenido
            (WCAG 2.1.1). Cuesta una parada de tabulación por página, que además sirve de destino de
            salto. */}
          <main className={`kapi-content${contentClassName ? ` ${contentClassName}` : ""}`} tabIndex={0}>
            {/* Reabrir el panel plegado cuando la página no trae `KapiPageHeader` que lo aloje.
                Va DENTRO del contenido y no flotando encima: un elemento del flujo reserva su
                lugar, así que no tapa texto nunca. El precio es que se va con el scroll, y es el
                precio correcto —una página con cabecera `sticky` lo conserva a mano—. Antes este
                lugar lo ocupaba un `padding-top` de 58px puesto justamente para despejar el botón
                flotante: mismo espacio, ahora con el botón adentro. Ver `reopenBus.ts`. */}
            {reopenInfo && reopenHosts === 0 && (
              <button
                type="button"
                className="kapi-paneltoggle kapi-content__reopen"
                onClick={reopenInfo.expand}
                aria-label={reopenInfo.label}
              >
                {reopenInfo.side === "right" ? (
                  <ChevronsLeft className="kapi-flip-rtl" size={16} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <ChevronsRight className="kapi-flip-rtl" size={16} strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            )}
            {children}
          </main>
          {panelRight}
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
      </KapiReopenContext.Provider>
    </KapiThemeContext.Provider>
  );
};
