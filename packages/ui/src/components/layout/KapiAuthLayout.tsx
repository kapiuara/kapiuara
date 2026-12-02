import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { slot } from "../slotsLogic";
import { gapValue, type KapiGap } from "./layoutPrimitives";
import { AUTH_LAYOUT_SLOTS } from "./authLayoutSlots";
import "./KapiAuthLayout.css";

/**
 * Partes de `KapiAuthLayout` que acepta `classNames`: `root`, `band`, `brand`, `aside`, `main`,
 * `form` y `footer`.
 */
export type KapiAuthLayoutClassNames = {
  [P in keyof typeof AUTH_LAYOUT_SLOTS.parts]?: string | undefined;
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<div>` raíz. */
export type KapiAuthLayoutProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte: `classNames={{ band: "mi-banda" }}`. Se suman a las propias. */
  classNames?: KapiAuthLayoutClassNames | undefined;
  /**
   * Marca del producto (logo + nombre), arriba de la banda. Va FUERA del `<main>`: es identidad,
   * no contenido de la pantalla, y no lleva encabezado.
   */
  brand?: ReactNode;
  /**
   * Texto de la banda: qué es el sistema, a qué se accede. En escritorio ocupa la columna de la
   * marca; en el celular va compacto en la banda de arriba. Va fuera del `<main>`: usá párrafos
   * o, como mucho, un `<h2>`; el `<h1>` es de la pantalla y va en `children`.
   */
  aside?: ReactNode;
  /**
   * La pantalla: formulario de ingreso, código de 2FA, elegir cuenta, restablecer contraseña. Va
   * dentro del ÚNICO `<main>`, centrado en su columna. Empezá con el `<h1>` de la pantalla
   * («Ingresar», «Verifica tu identidad»): es lo primero que lee quien salta al contenido.
   */
  children?: ReactNode;
  /**
   * Pie (aviso de conexión segura, enlaces legales, versión). El componente ya lo envuelve en un
   * `<footer>` fuera del `<main>` (el landmark `contentinfo`), así que pasá el contenido suelto:
   * un `<footer>` adentro de otro no es HTML válido (por eso no va un `KapiAppFooter` acá).
   */
  footer?: ReactNode;
  /** `id` del `<main>`, para un `KapiSkipLink` con `target` o un ancla. Sin `id`, el enlace lo encuentra igual. */
  mainId?: string | undefined;
  /**
   * Elemento del contenido. `main` es lo correcto cuando la pantalla de acceso ES la página.
   * Un `<main>` no puede ir dentro de otro landmark: si el marco vive dentro de una página que ya
   * tiene el suyo (una vista previa, un catálogo), poné `"section"` o `"div"`.
   * @default "main"
   */
  mainAs?: "main" | "section" | "div" | undefined;
  /**
   * Ancho máximo de la columna del formulario: número = px, string = largo CSS CON unidad.
   * @default "26rem"
   */
  formWidth?: KapiGap | undefined;
};

/**
 * Marco de las pantallas de acceso: ingresar, segundo factor, elegir cuenta, restablecer
 * contraseña. Todas comparten la misma forma —la marca a un lado, el formulario centrado al
 * otro— y cada sistema la venía escribiendo con su propio CSS.
 *
 * - Escritorio: dos columnas. La banda de marca (degradé del primario, sigue a `brandTheme` y al
 *   tema oscuro) ocupa la de inicio de arriba abajo con `brand` y `aside`; el formulario, la otra,
 *   con el pie abajo.
 * - Celular (≤ 768px): una columna. La banda pasa arriba, compacta, y el formulario sigue.
 *
 * Landmarks: `children` va en el único `<main>` (con `tabindex="-1"`, destino de
 * `KapiSkipLink`); `footer` es el `contentinfo`. La banda queda fuera de los dos. El fondo de la
 * banda se pisa con `--kapi-auth-band-bg` y su tinta con `--kapi-auth-band-fg`.
 *
 * ```tsx
 * <KapiAuthLayout
 *   brand={<MiLogo />}
 *   aside={<p>Un solo acceso para todas tus aplicaciones.</p>}
 *   footer={<span>Conexión segura</span>}
 * >
 *   <h1>Ingresar</h1>
 *   <MiFormulario />
 * </KapiAuthLayout>
 * ```
 */
export function KapiAuthLayout({
  ref,
  classNames,
  className,
  style,
  brand,
  aside,
  children,
  footer,
  mainId,
  mainAs: Contenido = "main",
  formWidth,
  ...rest
}: KapiAuthLayoutProps) {
  const ancho = gapValue(formWidth);
  const rootStyle = ancho === undefined ? style : ({ "--kapi-auth-form": ancho, ...style } as CSSProperties);
  return (
    <div {...rest} ref={ref} {...slot(AUTH_LAYOUT_SLOTS, "root", classNames, className)} style={rootStyle}>
      <div {...slot(AUTH_LAYOUT_SLOTS, "band", classNames)}>
        {brand != null && <div {...slot(AUTH_LAYOUT_SLOTS, "brand", classNames)}>{brand}</div>}
        {aside != null && <div {...slot(AUTH_LAYOUT_SLOTS, "aside", classNames)}>{aside}</div>}
      </div>
      <Contenido
        {...slot(AUTH_LAYOUT_SLOTS, "main", classNames)}
        {...(mainId === undefined ? {} : { id: mainId })}
        tabIndex={-1}
      >
        <div {...slot(AUTH_LAYOUT_SLOTS, "form", classNames)}>{children}</div>
      </Contenido>
      {footer != null && <footer {...slot(AUTH_LAYOUT_SLOTS, "footer", classNames)}>{footer}</footer>}
    </div>
  );
}
