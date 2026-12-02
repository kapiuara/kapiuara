import { useCallback, useMemo, useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { useGlobalRightClick } from "../../hooks/useGlobalRightClick";
import type { KapiDensity } from "../../hooks/densityLogic";
import type { KapiTheme } from "../../hooks/useKapiTheme";
import type { KapiBrandTheme } from "../../hooks/themeColorsLogic";
import type { KapiToneFamilies } from "../../hooks/toneFamilyLogic";
import { KapiContextMenu, type KapiMenuItem } from "../overlays/KapiContextMenu";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { SHELL_SLOTS } from "./shellSlots";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { KapiRootScope, useKapiRootWiring } from "./KapiRoot";
import { KapiReopenContext, type KapiReopenInfo } from "./reopenBus";
import "../navigation/navigation.css";

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van a la raíz `.kapi`. `data-theme`/`data-motion`
 * son propios y las variables del tema (`--kapi-font`, `--kapi-primary`…) ganan sobre `style`.
 */
/** Partes de `KapiShell` que acepta `classNames`: `root`, `content` (el `<main>`) y `reopen`. */
export type KapiShellClassNames = KapiClassNames<"shell">;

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
  contextMenuItems?: readonly KapiMenuItem[] | undefined;
  /** Mecánica global de click derecho (drag-scroll + supresión del menú nativo). */
  rightClick?: boolean | undefined;
  /** Monta acá toasts, tours, modales globales: viven DENTRO de `.kapi` (heredan tokens). */
  overlays?: ReactNode;
  /** Clase extra del `<main>` que envuelve el contenido. */
  contentClassName?: string | undefined;
  /**
   * Clases por parte: `classNames={{ content: "mi-contenido" }}`. Se suman a las propias. `root` es el
   * marco (lo mismo que `className`) y `content` el `<main>` (lo mismo que `contentClassName`, que se
   * mantiene). Cada parte además lleva `data-slot="shell-<parte>"`. El rail, el panel y la cabecera son
   * componentes aparte, con sus propias partes.
   */
  classNames?: KapiShellClassNames | undefined;
  /**
   * Namespace de las preferencias guardadas (tema, acento, fuente, movimiento). Default `kapi`
   * (`kapi:theme`…). Dos apps del design system en el mismo origen pasan uno distinto para no pisarse.
   */
  storageNamespace?: string | undefined;
  /**
   * Tema de marca: los colores de la identidad del producto (`primary`, `bg`, `ink`…). Es la base;
   * el acento y lo que la persona personalizó se aplican encima, color por color. Se deriva sobre
   * el tema claro u oscuro que se ve.
   * Plano (`{ primary, bg… }`) vale para los dos esquemas; `{ light, dark }` afina cada uno por
   * separado (un esquema que falta no hereda del otro).
   */
  brandTheme?: KapiBrandTheme | undefined;
  /**
   * Familias de tono propias de la app: colores semánticos nuevos (`ucuBlue`, `ember`…) que valen
   * donde un componente acepta `tone`. Cada una es `{ color }` (el esquema claro; el oscuro se
   * adapta solo hasta ser legible) o `{ light, dark }`; de `color` salen el tinte, el borde y la
   * tinta, o se fijan a mano. Para que `tone="ucuBlue"` compile hay que declararla en
   * `KapiCustomTones` (ver el README). Declararla fuera del componente o con `useMemo`: un objeto
   * nuevo por render recalcula el tema. Los contrastes se miden con `checkToneFamilyContrast`.
   */
  toneFamilies?: KapiToneFamilies | undefined;
  /**
   * Densidad de la interfaz: qué tan apretados o holgados son los controles. `compact` es para
   * pantallas administrativas con mucha información, `comfortable` para portales públicos y uso
   * táctil; `default` (lo de siempre) no cambia nada. Mueve los tres tamaños de control
   * (`--kapi-ctl-h-sm`, `--kapi-ctl-h` y `--kapi-ctl-h-lg`) escribiendo `data-density` en la raíz,
   * sin estilos inline, así que el CSS de la app sigue ganando. Con puntero táctil los controles
   * no bajan de `--kapi-tap` (44px) en ninguna densidad. Es un ajuste de la app, no una preferencia
   * de la persona: no se guarda. No reemplaza a `size` (que elige un tamaño de UN control).
   */
  density?: KapiDensity | undefined;
  /**
   * Tema que impone la APP: `"light"` o `"dark"`. Gana sobre lo guardado y sobre el sistema.
   *
   * Para una app host que ya tiene su propio modo oscuro: sin esto la raíz decide sola y las dos
   * quedan desincronizadas. No se guarda, igual que `density`. Ver `KapiRootProps.theme`.
   */
  theme?: KapiTheme | undefined;
};

/**
 * Marco de la app. Es la raíz `.kapi` (tokens, tema, fuente, raíz de portales) y compone:
 *
 *   [rail?] [panel?] <main.kapi-content> [panelRight?]
 *
 * Rail y paneles son opcionales e independientes: el contenido no depende de ninguno. Los overlays
 * sin ancla que se abren adentro (modal, offcanvas, toasts…) se montan en esta raíz, no en el primer
 * `.kapi` del documento. Para embeber unos pocos componentes en una página que ya existe, sin el
 * marco de la app, va `KapiRoot`.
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
  classNames,
  contentClassName = "",
  storageNamespace,
  brandTheme,
  toneFamilies,
  density,
  theme,
  style,
  ref,
  ...rest
}: KapiShellProps) => {
  // Tema, `dir` y raíz de portales: lo mismo que `KapiRoot` (la raíz sin marco de app).
  const root = useKapiRootWiring({
    storageNamespace,
    brandTheme,
    toneFamilies,
    density,
    theme,
    style,
    ref
  });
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
    <KapiRootScope wiring={root}>
      <KapiReopenContext.Provider value={reopenBus}>
        <div
          {...(root.dir ? { dir: root.dir } : {})}
          {...rest}
          {...slot(SHELL_SLOTS, "root", classNames, className)}
          {...root.attrs}
        >
          {rail}
          {panel}
          {/* `tabIndex` a propósito: este `main` es el que scrollea, y la cáscara no sabe si el
            consumidor pone algo enfocable adentro. Sin él un teclado no puede recorrer el contenido
            (WCAG 2.1.1). Cuesta una parada de tabulación por página, que además sirve de destino de
            salto. */}
          <main {...slot(SHELL_SLOTS, "content", classNames, contentClassName)} tabIndex={0}>
            {/* Reabrir el panel plegado cuando la página no trae `KapiPageHeader` que lo aloje.
                Va DENTRO del contenido y no flotando encima: un elemento del flujo reserva su
                lugar, así que no tapa texto nunca. El precio es que se va con el scroll, y es el
                precio correcto —una página con cabecera `sticky` lo conserva a mano—. Antes este
                lugar lo ocupaba un `padding-top` de 58px puesto justamente para despejar el botón
                flotante: mismo espacio, ahora con el botón adentro. Ver `reopenBus.ts`. */}
            {reopenInfo && reopenHosts === 0 && (
              <button
                type="button"
                {...slot(SHELL_SLOTS, "reopen", classNames, "kapi-paneltoggle")}
                onClick={reopenInfo.expand}
                aria-label={reopenInfo.label}
                aria-expanded={false}
                aria-controls={reopenInfo.controls}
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
    </KapiRootScope>
  );
};
