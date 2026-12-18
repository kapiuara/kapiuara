import { useState, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { useGlobalRightClick } from "../../hooks/useGlobalRightClick";
import { useDragScroll } from "../../hooks/useDragScroll";
import type { KapiDensity } from "../../hooks/densityLogic";
import type { KapiDragScrollTrigger } from "../../hooks/dragScrollLogic";
import type { KapiTheme, KapiThemePreference } from "../../hooks/useKapiTheme";
import type { KapiBrandTheme } from "../../hooks/themeColorsLogic";
import type { KapiAccentSetting } from "../../hooks/accentLogic";
import type { KapiInstitutionPreset } from "../../hooks/institutionLogic";
import type { KapiToneFamilies } from "../../hooks/toneFamilyLogic";
import { KapiContextMenu, type KapiMenuItem } from "../overlays/KapiContextMenu";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { SHELL_SLOTS } from "./shellSlots";
import { KapiRootScope, useKapiRootWiring } from "./KapiRoot";
import { KapiPanelCollapseProvider } from "./panelCollapse";
import "../navigation/navigation.css";
import "./KapiShell.css";

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van a la raíz `.kapi`. `data-theme`/`data-motion`
 * son propios y las variables del tema (`--kapi-font`, `--kapi-primary`…) ganan sobre `style`.
 */
/** Partes de `KapiShell` que acepta `classNames`: `root` y `content` (el `<main>`). */
export type KapiShellClassNames = KapiClassNames<"shell">;

export type KapiShellProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz del shell. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Navegación principal (típicamente `<KapiRail />`). OPCIONAL. */
  rail?: ReactNode;
  /**
   * How the shell draws its parts.
   *
   * - `"flat"` (default): rail, panels and content are separate surfaces split by lines.
   * - `"inset"`: the edge that faces the content goes, so rail and panels read as one piece around
   *   the page (the line between rail and panel stays), and the content is set into it with rounded corners and a margin. No colour
   *   changes: the frame keeps the card surface and the content the page background. On a phone
   *   the panels are drawers again.
   *
   * @default "flat"
   */
  surface?: "flat" | "inset" | undefined;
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
   * Preset de la INSTITUCIÓN: lo común a todos sus sistemas (fondos y neutros de los dos esquemas,
   * tipografía y radios). Es la capa de abajo: `brandTheme` le gana clave por clave y el color de
   * cada sistema va en `accent`.
   *
   * Lo escribe la app (`KapiInstitutionPreset`): la librería no trae instituciones, porque no es de
   * ninguna. Las fuentes que nombre el preset las carga la app; sin ellas cae en Roboto.
   */
  institution?: KapiInstitutionPreset | undefined;
  /**
   * Color del SISTEMA: un preset con nombre de `KAPI_ACCENTS` (`"teal"`, `"orange"`…, doce tonos
   * validados en los dos esquemas) o cualquier color hex/`rgb()`. Se ajusta solo en cada esquema
   * hasta leerse (AA, 4,5:1) sobre el fondo y la tarjeta, y de él salen el hover, el tinte, el
   * borde y la tinta encima. Así los sistemas de una institución comparten el marco y se
   * distinguen por el color. El acento que elija la persona (`setAccent`) le sigue ganando.
   *
   * Uno por esquema con `{ light, dark }` cuando la marca usa otro color en cada uno (azul en claro,
   * dorado en oscuro): cada uno se ajusta igual hasta leerse.
   *
   * Con roles, `{ action, mark }` (`KapiAccentRoles`, cada uno un color o `{ light, dark }`): `action`
   * es lo de arriba (botones, enlaces, texto del activo) y `mark` el color de MARCA, la franja del
   * marco y los indicadores del activo, que va tal cual, sin oscurecer. Un indicador pide 3:1
   * (WCAG 1.4.11): donde la marca no llega queda en el color de acción. Sin `mark`, la marca es la
   * acción, como siempre.
   */
  accent?: KapiAccentSetting | undefined;
  /**
   * Familias de tono propias de la app: colores semánticos nuevos (`navy`, `ember`…) que valen
   * donde un componente acepta `tone`. Cada una es `{ color }` (el esquema claro; el oscuro se
   * adapta solo hasta ser legible) o `{ light, dark }`; de `color` salen el tinte, el borde y la
   * tinta, o se fijan a mano. Para que `tone="navy"` compile hay que declararla en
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
  /** Botón que dispara el arrastre para scrollear en toda la app. Ver `KapiRootProps.dragScrollTrigger`. @default "secondary" */
  dragScrollTrigger?: KapiDragScrollTrigger | undefined;
  /**
   * Tema con el que arranca la app si la persona todavía no eligió uno (`"light"`, `"dark"` o
   * `"system"`): `"light"` empieza claro aunque el SO esté en oscuro. NO se guarda; lo que la persona
   * elige sí, y desde ahí gana. Pasa el mismo valor al script de arranque
   * (`kapiThemeBoot({ defaultPreference })`) para que el primer cuadro no destelle. @default "system"
   */
  defaultThemePreference?: KapiThemePreference | undefined;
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
  surface = "flat",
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
  institution,
  accent,
  toneFamilies,
  density,
  dragScrollTrigger,
  theme,
  defaultThemePreference,
  style,
  ref,
  ...rest
}: KapiShellProps) => {
  // Tema, `dir` y raíz de portales: lo mismo que `KapiRoot` (la raíz sin marco de app).
  const root = useKapiRootWiring({
    storageNamespace,
    brandTheme,
    institution,
    accent,
    toneFamilies,
    density,
    dragScrollTrigger,
    theme,
    defaultThemePreference,
    style,
    ref
  });
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  // Este componente es el padre del provider de la raíz: el disparador va directo, no por contexto.
  // `onMenu` como el global: si el área toma el click derecho, el doble click derecho sigue abriendo el menú.
  const openMenu = contextMenuItems?.length ? (x: number, y: number) => setMenu({ x, y }) : undefined;
  const contentRef = useDragScroll<HTMLElement>({
    optIn: true,
    trigger: root.dragScrollTrigger,
    onMenu: openMenu
  });

  useGlobalRightClick({
    enabled: rightClick,
    onMenu: openMenu
  });

  return (
    <KapiRootScope wiring={root}>
      <KapiPanelCollapseProvider>
        <div
          {...(root.dir ? { dir: root.dir } : {})}
          {...rest}
          {...slot(SHELL_SLOTS, "root", classNames, surface === "inset" && "kapi-shell--inset", className)}
          {...root.attrs}
        >
          {rail}
          {panel}
          {/* `tabIndex` a propósito: este `main` es el que scrollea, y la cáscara no sabe si el
            consumidor pone algo enfocable adentro. Sin él un teclado no puede recorrer el contenido
            (WCAG 2.1.1). Cuesta una parada de tabulación por página, que además sirve de destino de
            salto. */}
          <main ref={contentRef} {...slot(SHELL_SLOTS, "content", classNames, contentClassName)} tabIndex={0}>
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
      </KapiPanelCollapseProvider>
    </KapiRootScope>
  );
};
