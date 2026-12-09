import { joinClasses } from "../rootProps";
import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { slot } from "../slotsLogic";
import { resolveContentWidth, type KapiContentWidth } from "./frameLogic";
import { AUTH_LAYOUT_SLOTS } from "./authLayoutSlots";
import type { KapiCardTitleElement } from "./KapiCard";
import "./KapiAuthLayout.css";

/**
 * Partes de `KapiAuthLayout` que acepta `classNames`: `root`, `band`, `top`, `brand`, `actions`,
 * `copy`, `eyebrow`, `headline`, `lead`, `aside`, `main`, `form`, `intro`, `title`, `subtitle` y
 * `footer`.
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
   * Controles en el extremo final de la fila de la marca (el cambio de tema, el idioma). Van en
   * la tinta de la banda: un `KapiButton` o `KapiIconButton` `variant="ghost"` (sin `tone`) toma
   * `--kapi-authlayout-band-fg` en vez de su color propio.
   */
  bandActions?: ReactNode;
  /** Volanta: línea corta en mayúsculas sobre el titular («Acceso único»), en el color de acento. */
  eyebrow?: ReactNode;
  /**
   * Titular grande de la banda. Se dibuja como `<p>`: el `<h1>` es de la pantalla y va en
   * `children`. La parte que se marca con `<em>` va en el color de acento
   * (`--kapi-authlayout-accent`) y sin itálica: `<>Una cuenta para <em>todo</em></>`.
   */
  headline?: ReactNode;
  /** Bajada bajo el titular: una o dos líneas que explican a qué se accede. */
  lead?: ReactNode;
  /**
   * Texto libre de la banda, debajo de la bajada: qué es el sistema, a qué se accede. En
   * escritorio ocupa la columna de la marca; en el celular va compacto en la banda de arriba. Va
   * fuera del `<main>`: usá párrafos; el `<h1>` es de la pantalla y va en `children`.
   */
  aside?: ReactNode;
  /**
   * La pantalla: formulario de ingreso, código de 2FA, elegir cuenta, restablecer contraseña. Va
   * dentro del ÚNICO `<main>`, centrado en su columna. Empezá con el `<h1>` de la pantalla
   * («Ingresar», «Verifica tu identidad»), o pasalo en `formTitle`: es lo primero que lee quien
   * salta al contenido.
   */
  children?: ReactNode;
  /**
   * Título de la pantalla, arriba del formulario y dentro del `<main>` («Ingresar», «Verifica tu
   * identidad»). Es el encabezado de la página: se dibuja como `<h1>` (ver `formTitleAs`). Con él
   * no hace falta poner el `<h1>` en `children`. Como `formWidth` y `formSurface`, es del
   * formulario; no pisa el `title` nativo de la raíz.
   */
  formTitle?: ReactNode;
  /**
   * Nivel de encabezado de `formTitle`. `"h1"` porque la pantalla de acceso ES la página y este es
   * su título; con `mainAs` distinto de `"main"` (el marco dentro de otra página, que ya tiene su
   * `<h1>`), bajalo a `"h2"` o al que siga en el esquema. El tamaño no cambia con el nivel.
   * @default "h1"
   */
  formTitleAs?: "h1" | KapiCardTitleElement | undefined;
  /** Bajada bajo `formTitle`: una línea que dice qué pedir («Usa tu correo institucional»). Es un `<p>`. */
  formSubtitle?: ReactNode;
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
   * Ancho máximo de la columna del formulario: un nombre de la escala de anchos (`sm` … `xl`), número
   * = px o largo CSS CON unidad.
   * @default "26rem"
   */
  formWidth?: KapiContentWidth | undefined;
  /**
   * Superficie de la columna del formulario: `"card"` lo pone sobre una tarjeta elevada (fondo,
   * borde, radio, sombra y relleno, cada uno con su variable `--kapi-authlayout-card-*`);
   * `"plain"` lo deja sobre el fondo de la página.
   * @default "plain"
   */
  formSurface?: "card" | "plain" | undefined;
  /**
   * Forma del marco. `"split"`: la banda ocupa una columna de arriba abajo y el formulario la otra.
   * `"centered"`: sin banda de color; sobre el fondo normal de la página, el contenido va centrado
   * en un ancho máximo, con la marca y las acciones arriba, el texto a un lado y el formulario al
   * otro. En el celular las dos quedan en una columna.
   * @default "split"
   */
  layout?: "split" | "centered" | undefined;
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
 * Landmarks: la banda es un `<header>` (el `banner` de la página: marca, acciones, volanta,
 * titular y bajada); `children` va en el único `<main>` (con `tabindex="-1"`, destino de
 * `KapiSkipLink`); `footer` es el `contentinfo`. Ningún texto queda fuera de un landmark. Con
 * `mainAs` distinto de `"main"` (el marco dentro de otra página), el `<header>` queda adentro del
 * landmark de afuera y deja de ser `banner`, que es lo correcto.
 *
 * Variables CSS (se cambian en una raíz `.kapi`, en `brandTheme.tokens` o con `style`; nunca
 * pisando selectores). Todas tienen default en un token:
 * - Página: `--kapi-authlayout-bg` (`--kapi-bg`).
 * - Banda: `--kapi-authlayout-band-bg` (degradé del primario), `--kapi-authlayout-band-fg`
 *   (`--kapi-primary-fg`), `--kapi-authlayout-band-muted` (la bajada: la tinta de la banda al
 *   82%), `--kapi-authlayout-band-padding` (`--kapi-space-18`), `--kapi-authlayout-accent`
 *   (volanta y `<em>` del titular; por defecto la tinta de la banda).
 * - Nombre de marca: `--kapi-authlayout-brand-font` (`--kapi-font`), `--kapi-authlayout-brand-size`
 *   (`--kapi-fs-lg`) y `--kapi-authlayout-brand-weight` (`700`).
 * - Titular: `--kapi-authlayout-headline-font` (`--kapi-font-heading`) y
 *   `--kapi-authlayout-headline-size` (de `--kapi-fs-2xl` a `--kapi-fs-4xl` según el ancho).
 * - Formulario: `--kapi-authlayout-form-width` (`26rem`, también con `formWidth`).
 * - Encabezado del formulario (`formTitle`, `formSubtitle`): `--kapi-authlayout-title-size`
 *   (`--kapi-fs-2xl`) y `--kapi-authlayout-subtitle-color` (`--kapi-muted`).
 * - Tarjeta (`formSurface="card"`): `--kapi-authlayout-card-bg` (`--kapi-card`),
 *   `--kapi-authlayout-card-border` (`--kapi-line`), `--kapi-authlayout-card-radius`
 *   (`--kapi-radius`), `--kapi-authlayout-card-shadow` (`--kapi-shadow-card`) y
 *   `--kapi-authlayout-card-padding` (`--kapi-space-14` `--kapi-space-12`).
 *
 * ```tsx
 * <KapiAuthLayout
 *   brand={<MiLogo />}
 *   bandActions={<MiCambioDeTema />}
 *   eyebrow="Acceso único"
 *   headline={<>Una cuenta para <em>todas tus aplicaciones</em></>}
 *   lead="Ingresa una vez y entra a todo."
 *   formSurface="card"
 *   footer={<span>Conexión segura</span>}
 *   formTitle="Ingresar"
 *   formSubtitle="Usa tu correo institucional."
 * >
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
  bandActions,
  eyebrow,
  headline,
  lead,
  aside,
  formTitle,
  formTitleAs: Titulo = "h1",
  formSubtitle,
  children,
  footer,
  mainId,
  mainAs: Contenido = "main",
  formWidth,
  formSurface = "plain",
  layout = "split",
  ...rest
}: KapiAuthLayoutProps) {
  const ancho = resolveContentWidth(formWidth);
  const rootStyle =
    ancho === undefined ? style : ({ "--kapi-authlayout-form-width": ancho, ...style } as CSSProperties);
  const hasTop = brand != null || bandActions != null;
  const hasCopy = eyebrow != null || headline != null || lead != null || aside != null;
  return (
    <div
      {...rest}
      ref={ref}
      {...slot(
        AUTH_LAYOUT_SLOTS,
        "root",
        classNames,
        joinClasses(layout === "centered" ? "kapi-auth--centered" : undefined, className)
      )}
      style={rootStyle}
    >
      <header {...slot(AUTH_LAYOUT_SLOTS, "band", classNames)}>
        {hasTop && (
          <div {...slot(AUTH_LAYOUT_SLOTS, "top", classNames)}>
            {brand != null && <div {...slot(AUTH_LAYOUT_SLOTS, "brand", classNames)}>{brand}</div>}
            {bandActions != null && (
              <div {...slot(AUTH_LAYOUT_SLOTS, "actions", classNames)}>{bandActions}</div>
            )}
          </div>
        )}
        {hasCopy && (
          <div {...slot(AUTH_LAYOUT_SLOTS, "copy", classNames)}>
            {eyebrow != null && <p {...slot(AUTH_LAYOUT_SLOTS, "eyebrow", classNames)}>{eyebrow}</p>}
            {headline != null && <p {...slot(AUTH_LAYOUT_SLOTS, "headline", classNames)}>{headline}</p>}
            {lead != null && <p {...slot(AUTH_LAYOUT_SLOTS, "lead", classNames)}>{lead}</p>}
            {aside != null && <div {...slot(AUTH_LAYOUT_SLOTS, "aside", classNames)}>{aside}</div>}
          </div>
        )}
      </header>
      <Contenido
        {...slot(AUTH_LAYOUT_SLOTS, "main", classNames)}
        {...(mainId === undefined ? {} : { id: mainId })}
        tabIndex={-1}
      >
        <div
          {...slot(
            AUTH_LAYOUT_SLOTS,
            "form",
            classNames,
            formSurface === "card" ? "kapi-auth__form--card" : undefined
          )}
        >
          {(formTitle != null || formSubtitle != null) && (
            <div {...slot(AUTH_LAYOUT_SLOTS, "intro", classNames)}>
              {formTitle != null && (
                <Titulo {...slot(AUTH_LAYOUT_SLOTS, "title", classNames)}>{formTitle}</Titulo>
              )}
              {formSubtitle != null && (
                <p {...slot(AUTH_LAYOUT_SLOTS, "subtitle", classNames)}>{formSubtitle}</p>
              )}
            </div>
          )}
          {children}
        </div>
      </Contenido>
      {footer != null && <footer {...slot(AUTH_LAYOUT_SLOTS, "footer", classNames)}>{footer}</footer>}
    </div>
  );
}
