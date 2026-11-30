import type { HTMLAttributes, ReactNode, Ref } from "react";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { gapValue, type KapiGap } from "./layoutPrimitives";
import { FRAME_SLOTS } from "./frameSlots";
import "./KapiAppFrame.css";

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
  headerHeight?: KapiGap | undefined;
  /**
   * El panel lateral, a la izquierda del contenido. Acá va lo que quieras: un
   * `KapiContextSlot` (que trae ancho configurable, colapso a riel y redimensionado), un
   * `KapiRail`, o tu propia navegación. El marco sólo resuelve DÓNDE va, no QUÉ es: ésa es la
   * diferencia con `KapiShell`, que trae los suyos y por eso no sirve cuando necesitás otros.
   */
  panel?: ReactNode;
  /** Panel del otro lado, a la derecha del contenido. */
  panelRight?: ReactNode;
  /** Contenido de la página; va en el `<main>`, que es el único que scrollea. */
  children?: ReactNode;
  /**
   * Relleno del contenido: número = px, string = largo CSS CON unidad. Sólo el contenido lo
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
   * Elemento del contenido. `main` es lo correcto cuando el marco ES la página, y por eso es el
   * default. Un `<main>` NO puede ir dentro de otro landmark: si el marco vive adentro de una
   * página que ya tiene el suyo —un panel embebido, una vista de catálogo, un widget—, poné
   * `"section"` o `"div"`, o el lector anuncia dos contenidos principales y ninguno es el
   * principal. Lo caza `axe` con `landmark-main-is-top-level`.
   * @default "main"
   */
  contentAs?: "main" | "section" | "div" | undefined;
  /** Clases por parte: `classNames={{ content: "mi-contenido" }}`. Se suman a las propias. */
  classNames?: KapiAppFrameClassNames | undefined;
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
  className,
  classNames,
  style,
  ...rest
}: KapiAppFrameProps) {
  const alto = gapValue(headerHeight);
  const relleno = gapValue(contentPadding);
  const vars = {
    ...(alto === undefined ? {} : { "--kapi-frame-header": alto }),
    ...(relleno === undefined ? {} : { "--kapi-frame-pad": relleno })
  } as Record<string, string>;

  return (
    <div
      ref={ref}
      {...rest}
      {...slot(
        FRAME_SLOTS,
        "root",
        classNames,
        header == null ? `kapi-frame--sin-cabecera ${className ?? ""}`.trim() : className
      )}
      style={{ ...vars, ...style }}
    >
      {header != null && <header {...slot(FRAME_SLOTS, "header", classNames)}>{header}</header>}
      <div {...slot(FRAME_SLOTS, "body", classNames)}>
        {panel}
        <Contenido
          {...slot(FRAME_SLOTS, "content", classNames)}
          tabIndex={-1}
          {...(contentLabel === undefined ? {} : { "aria-label": contentLabel })}
        >
          {children}
        </Contenido>
        {panelRight}
      </div>
    </div>
  );
}
