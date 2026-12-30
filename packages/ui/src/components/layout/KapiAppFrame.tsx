import { useLayoutEffect, useRef, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { gapValue, lengthValue, type KapiGap } from "./layoutPrimitives";
import { FRAME_SLOTS } from "./frameSlots";
import { resolveContentWidth, type KapiContentWidth } from "./frameLogic";
import "./KapiAppFrame.css";
import "./layout-primitives.css";
import { noteFrameReset } from "./frameReset";
import { KapiPanelCollapseProvider } from "./panelCollapse";
import { winOf } from "../../hooks/ownerDocument";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useDragScroll } from "../../hooks/useDragScroll";

/**
 * Partes de `KapiAppFrame` que acepta `classNames`: `root`, `header`, `body` y `content`
 * (el `<main>`). El tipo se deriva del catálogo: escribir las partes a mano acá las duplicaría
 * y se desincronizarían la primera vez que se agregue una.
 */
export type KapiAppFrameClassNames = KapiClassNames<"frame">;

export type KapiAppFrameProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz del marco. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Cabecera fija arriba, del ancho completo. Sin `header` no se dibuja el elemento: un
   * `<header>` vacío sigue ocupando su caja y deja una franja en blanco.
   */
  header?: ReactNode;
  /**
   * Alto de la cabecera: número = px, string = largo CSS CON unidad (`"3.25rem"`,
   * `"var(--kapi-space-16)"`). Sin esto la cabecera mide lo que su contenido.
   */
  headerHeight?: number | string | undefined;
  /**
   * El panel lateral, a la izquierda del contenido. Acá va lo que quieras: un
   * `KapiContextSlot` (que trae ancho configurable, colapso a riel y redimensionado), un
   * `KapiRail`, o tu propia navegación. El marco sólo resuelve DÓNDE va, no QUÉ es: ésa es la
   * diferencia con `KapiShell`, que trae los suyos y por eso no sirve cuando necesitás otros.
   * En el celular, el botón que reabre un `KapiContextSlot` plegado es un flotante del propio
   * slot, abajo al inicio; ninguna cabecera lo aloja, y el contenido le deja lugar al final.
   */
  panel?: ReactNode;
  /** Panel del otro lado, a la derecha del contenido. */
  panelRight?: ReactNode;
  /** Contenido de la página; va en el `<main>`, que es el único que scrollea. */
  children?: ReactNode;
  /**
   * Relleno del contenido: un nombre de la escala de espacios (`"xs"` … `"xl"`), número = px o largo CSS CON unidad. Sólo el contenido lo
   * lleva; la cabecera y los paneles ponen el suyo.
   * @default "var(--kapi-space-8)"
   */
  contentPadding?: KapiGap | undefined;
  /**
   * Etiqueta accesible del `<main>`. Con más de una región de scroll en la pantalla, un lector
   * las anuncia por su nombre; sin nombre dice «región» y no se distingue del panel.
   */
  contentLabel?: string | undefined;
  /**
   * Lo PRIMERO del DOM, antes de la cabecera y fuera del layout.
   *
   * Para lo que tiene que estar antes que todo lo demás en orden de lectura y de tabulación: un
   * enlace de «saltar al contenido», un aviso de sesión por vencer, una barra de modo prueba.
   * No lleva estilo propio: lo pone quien lo usa.
   */
  before?: ReactNode;
  /**
   * `id` del contenido. Hace falta cuando algo tiene que apuntarlo: un enlace de saltar al
   * contenido (`href="#contenido"`), un `aria-controls`, un ancla. El `id` suelto del
   * componente va a la raíz, que no es lo que ese enlace quiere.
   */
  contentId?: string | undefined;
  /**
   * Cómo se sostienen la cabecera y los paneles.
   *
   * - `"flow"` (default): son hermanos de un flex y el `<main>` es el ÚNICO que scrollea. El
   *   documento mide la ventana. Es el modelo más simple y no hay que compensar con relleno
   *   nada que salga del flujo.
   * - `"fixed"`: están en `position: fixed` y scrollea el DOCUMENTO; el contenido se corre con
   *   relleno para dejarles lugar. Hace falta cuando algo necesita que el documento tenga el
   *   alto real del contenido — una captura `fullPage`, imprimir, un `scrollIntoView` del host
   *   o un ancla `#id`. En `flow` esas cosas ven una página del alto de la ventana.
   *
   * @default "flow"
   */
  layout?: "flow" | "fixed" | undefined;
  /**
   * How the frame draws its parts.
   *
   * - `"flat"` (default): header, panels and content are three surfaces split by lines.
   * - `"inset"`: header, rail and panels join with no line between them, so they read as one
   *   piece around the page, and the content is set into it with rounded corners and a margin.
   *   No colour changes: the frame keeps the card surface and the content the page background.
   *   On a phone the panels are drawers again. Only in `layout="flow"`.
   *
   * @default "flat"
   */
  surface?: "flat" | "inset" | undefined;
  /**
   * Ancho del panel izquierdo. SÓLO en `layout="fixed"`: ahí el marco tiene que saberlo para
   * correr el contenido, porque un elemento fijo no empuja a nadie. En `flow` lo decide el
   * panel y el marco no necesita enterarse. En celular (`SHELL_MOBILE_QUERY`, ≤ 768px) el panel
   * no está acoplado y el ancho NO se reserva: el contenido y la cabecera van de borde a borde.
   */
  panelWidth?: number | string | undefined;
  /**
   * Elemento del contenido. `main` es lo correcto cuando el marco ES la página, y por eso es el
   * default. Un `<main>` NO puede ir dentro de otro landmark: si el marco vive adentro de una
   * página que ya tiene el suyo —un panel embebido, una vista de catálogo, un widget—, poné
   * `"section"` o `"div"`, o el lector anuncia dos contenidos principales y ninguno es el
   * principal. Lo caza `axe` con `landmark-main-is-top-level`.
   * @default "main"
   */
  contentAs?: "main" | "section" | "div" | undefined;
  /**
   * Ancho máximo del contenido: una columna centrada dentro del `<main>`. Un nombre de la escala
   * compartida (`"sm"` · `"md"` · `"lg"` · `"xl"`, y los de uso `"narrow"` · `"form"` · `"reading"`:
   * los tokens `--kapi-width-*`), `"full"` (de borde a
   * borde, lo mismo que no pasarlo), un número (px) o cualquier largo CSS (`"70ch"`) como escape.
   * El fondo y el scroll siguen siendo del `<main>` entero; sólo la columna se angosta. Para que la
   * marca de la `KapiAppBar` caiga sobre el borde de la columna, pasale el mismo valor a su
   * `maxWidth`.
   */
  contentWidth?: KapiContentWidth | undefined;
  /**
   * Barra inferior del celular, típicamente una `KapiBottomNav`. Va como último hijo de la raíz,
   * fuera del `<main>` que scrollea: una barra fija dentro de una zona con scroll, `transform` o
   * `container-type` quedaría anclada a esa zona. Mientras se ve, el contenido ya suma su alto al
   * relleno de abajo (`--kapi-bottomnav-space`).
   */
  bottomNav?: ReactNode;
  /**
   * Pie del contenido (el de una página pública: enlaces, la institución). Va dentro del `<main>`,
   * después de la página, y queda abajo de todo aunque la página sea corta: el contenido pasa a
   * columna y la página toma el alto que sobra. Con una página larga, aparece al final del scroll.
   */
  footer?: ReactNode;
  /** Clases por parte: `classNames={{ content: "mi-contenido" }}`. Se suman a las propias. */
  classNames?: KapiAppFrameClassNames | undefined;
  /**
   * Identifica la pantalla que se está viendo; cuando cambia, el marco lleva su scroll arriba.
   * Con un router: `scrollKey={location.pathname}`. Hace falta porque el router y el navegador
   * sólo resetean la ventana, y en `layout="flow"` la ventana no se mueve: scrollea el contenido,
   * así que una página nueva se abría a la altura en que había quedado la anterior. En
   * `layout="fixed"` lleva arriba el documento. El primer render no mueve nada (la posición
   * inicial es del navegador) ni tampoco un re-render con la misma clave, y el foco no se toca.
   * Pasa sólo lo que cambia de pantalla: con `pathname + search` un filtro en la URL también
   * volvería arriba. Sin la prop, el marco nunca mueve el scroll.
   */
  scrollKey?: string | number | undefined;
};

/**
 * Publica el ancho del contenido (caja de relleno, sin la barra de scroll) en
 * `--kapi-frame-content-w`. Lo usa la banda `KapiPageHeader variant="hero" bleed` para ir de borde
 * a borde del contenido aunque viva en una columna más angosta. No hay forma de saberlo en CSS sin
 * volver al contenido un contenedor de tamaño, y eso lo haría también el bloque contenedor de todo
 * lo `position: fixed` de adentro. Se escribe directo en el DOM: no re-renderiza nada.
 */
const useContentWidth = (contentRef: { readonly current: HTMLElement | null }) => {
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return undefined;
    const write = () => el.style.setProperty("--kapi-frame-content-w", `${el.clientWidth}px`);
    write();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(write);
    observer.observe(el);
    return () => observer.disconnect();
  }, [contentRef]);
};

/**
 * Lleva arriba el scroll del que el marco es dueño cada vez que cambia `scrollKey`. Va en un
 * efecto de layout, antes de pintar, para que la página nueva no se vea un cuadro a la altura de
 * la anterior. Compara contra la clave anterior en vez de saltear "el primer efecto": así el doble
 * montaje de `StrictMode` tampoco mueve nada.
 */
const useScrollReset = (
  scrollKey: string | number | undefined,
  contentRef: { readonly current: HTMLElement | null },
  documentScrolls: boolean
) => {
  const previous = useRef(scrollKey);
  useLayoutEffect(() => {
    if (Object.is(previous.current, scrollKey)) return;
    previous.current = scrollKey;
    if (scrollKey === undefined) return;
    const el = contentRef.current;
    // `scrollTop` y no `scrollTo`: es instantáneo y existe en todos los entornos.
    if (el && el.scrollTop !== 0) {
      noteFrameReset(el);
      el.scrollTop = 0;
    }
    if (documentScrolls) {
      const win = winOf(el);
      if (win && win.scrollY !== 0) noteFrameReset(win);
      win?.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [scrollKey, contentRef, documentScrolls]);
};

/**
 * El marco de una app: cabecera arriba, panel(es) al costado y el contenido en el medio.
 *
 * Existe porque cuatro apps reales lo venían reescribiendo cada una por su lado, y ninguna
 * podía usar `KapiShell`: ese trae su propio riel y su propio panel, y el que necesita otra
 * cosa se termina escribiendo el layout entero. Acá los paneles los ponés vos.
 *
 * ```tsx
 * <KapiAppFrame
 *   header={<MiCabecera />}
 *   headerHeight="3.25rem"
 *   panel={
 *     <KapiContextSlot collapsedMode="mini" defaultWidth={240}>
 *       <KapiTree nodes={secciones} />
 *     </KapiContextSlot>
 *   }
 *   contentLabel="Contenido"
 * >
 *   <Outlet />
 * </KapiAppFrame>
 * ```
 *
 * El `<main>` es el ÚNICO que scrollea: el marco ocupa el alto de la ventana y el contenido se
 * mueve adentro. Por eso la cabecera y el panel quedan siempre a la vista sin que nada esté en
 * posición fija, y sin tener que compensar con relleno lo que un elemento fijo saca del flujo.
 *
 * Ese `<main>` reserva el carril de la barra de scroll aunque la página sea corta
 * (`scrollbar-gutter: stable`), así el contenido no se corre al pasar de una página corta a una
 * larga. El carril lo pinta el fondo del marco o el del propio contenido, nunca queda una franja
 * vacía de otro color. Para apagarlo: `--kapi-frame-gutter: auto` en una clase del marco o de
 * `classNames.content`. En
 * `layout="fixed"` y al imprimir no aplica: ahí el `<main>` no scrollea.
 */
export function KapiAppFrame({
  ref,
  header,
  headerHeight,
  panel,
  panelRight,
  children,
  contentPadding,
  contentLabel,
  contentAs: Contenido = "main",
  layout = "flow",
  surface = "flat",
  panelWidth,
  before,
  contentId,
  contentWidth,
  bottomNav,
  footer,
  className,
  classNames,
  style,
  scrollKey,
  ...rest
}: KapiAppFrameProps) {
  const columna = resolveContentWidth(contentWidth);
  const alto = lengthValue(headerHeight);
  const relleno = gapValue(contentPadding);
  const anchoPanel = lengthValue(panelWidth);
  const contentRef = useRef<HTMLElement | null>(null);
  useContentWidth(contentRef);
  // Arrastrar para scrollear el contenido: de adhesión, sólo si la raíz (`dragScrollTrigger`) lo pide.
  const dragRef = useDragScroll<HTMLDivElement>({ optIn: true });
  const setContent = useMergedRefs<HTMLDivElement>(contentRef as Ref<HTMLDivElement>, dragRef);
  useScrollReset(scrollKey, contentRef, layout === "fixed");
  const vars = {
    ...(alto === undefined ? {} : { "--kapi-frame-header": alto }),
    ...(relleno === undefined ? {} : { "--kapi-frame-pad": relleno }),
    ...(anchoPanel === undefined ? {} : { "--kapi-frame-panel": anchoPanel }),
    ...(columna === undefined ? {} : { "--kapi-frame-max": columna })
  } as Record<string, string>;

  return (
    // El pedido de plegar el panel (`useKapiPanelCollapse`) también vale en este marco.
    <KapiPanelCollapseProvider>
      <div
        ref={ref}
        {...rest}
        {...slot(
          FRAME_SLOTS,
          "root",
          classNames,
          layout === "fixed" && "kapi-frame--fijo",
          layout !== "fixed" && surface === "inset" && "kapi-frame--inset",
          layout === "fixed" && anchoPanel !== undefined && "kapi-frame--panel-ancho",
          header == null && "kapi-frame--sin-cabecera",
          className
        )}
        style={{ ...vars, ...style }}
      >
        {before}
        {header != null && <header {...slot(FRAME_SLOTS, "header", classNames)}>{header}</header>}
        <div {...slot(FRAME_SLOTS, "body", classNames)}>
          {panel}
          <Contenido
            ref={setContent}
            {...slot(FRAME_SLOTS, "content", classNames)}
            {...(contentId === undefined ? {} : { id: contentId })}
            tabIndex={-1}
            {...(contentLabel === undefined ? {} : { "aria-label": contentLabel })}
          >
            {/* La columna existe SIEMPRE: si apareciera sólo con `contentWidth`, pasar de no tenerlo a
              tenerlo cambiaría el padre de `children` y React desmontaría la pantalla entera (una
              pantalla que carga al montar entraba en bucle). Sin ancho es `display: contents`. */}
            <div
              {...slot(
                FRAME_SLOTS,
                "column",
                classNames,
                columna === undefined && "kapi-frame__column--full"
              )}
            >
              {children}
            </div>
            {footer != null && <footer {...slot(FRAME_SLOTS, "footer", classNames)}>{footer}</footer>}
          </Contenido>
          {panelRight}
        </div>
        {bottomNav}
      </div>
    </KapiPanelCollapseProvider>
  );
}
