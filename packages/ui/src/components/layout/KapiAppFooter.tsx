import type { HTMLAttributes, ReactNode, Ref } from "react";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import { APP_FOOTER_SLOTS } from "./appFooterSlots";
import "./KapiAppFooter.css";

/** Textos de `KapiAppFooter`. */
export type KapiAppFooterLabels = {
  /** Nombre accesible del `<nav>` de los enlaces (hay otra navegación en la pantalla). */
  links: string;
};

export const DEFAULT_APP_FOOTER_LABELS: KapiAppFooterLabels = {
  links: "Enlaces del pie"
};

/** Partes de `KapiAppFooter` que acepta `classNames`: `root`, `copyright`, `links` y `version`. */
export type KapiAppFooterClassNames = {
  [P in keyof typeof APP_FOOTER_SLOTS.parts]?: string | undefined;
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<footer>`. */
export type KapiAppFooterProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** Ref al `<footer>`. */
  ref?: Ref<HTMLElement> | undefined;
  /** Clases por parte: `classNames={{ version: "mi-version" }}`. Se suman a las propias. */
  classNames?: KapiAppFooterClassNames | undefined;
  /** Derechos y autoría (`© 2026 Mi organización`). Va primero. */
  copyright?: ReactNode;
  /**
   * Enlaces (ayuda, privacidad, términos). Van dentro de un `<nav>` con nombre propio; pasá los
   * `<a>` o los `<Link>` de tu router, el pie no los dibuja por vos.
   */
  links?: ReactNode;
  /** Versión y build de la app (`v1.4.0 · a1b2c3d`). Va al final, en monoespaciada. */
  version?: ReactNode;
  /** Contenido extra, después de la versión (un selector de idioma, un estado). */
  children?: ReactNode;
  /** Textos propios (`links`); pisan a los del `KapiLocaleProvider`. */
  labels?: KapiLabelsOverride<KapiAppFooterLabels> | undefined;
};

/**
 * Pie de app: una línea chica y apagada con derechos, enlaces y versión.
 *
 * Va como ÚLTIMO hijo del contenido que scrollea (el `<main>` de `KapiAppFrame`, el contenido de
 * `KapiShell`): no es fijo, aparece al llegar al final. Si el contenedor es un flex en columna
 * (el contenido del shell lo es) se va al fondo aunque la página sea corta. Es un `<footer>`
 * suelto: fuera de un `<main>` o de una sección es el landmark `contentinfo`.
 */
export function KapiAppFooter({
  ref,
  classNames,
  className,
  copyright,
  links,
  version,
  children,
  labels,
  ...rest
}: KapiAppFooterProps) {
  const tx = useLabels("appFooter", DEFAULT_APP_FOOTER_LABELS, labels);
  return (
    <footer {...rest} ref={ref} {...slot(APP_FOOTER_SLOTS, "root", classNames, className)}>
      {copyright != null && <span {...slot(APP_FOOTER_SLOTS, "copyright", classNames)}>{copyright}</span>}
      {links != null && (
        <nav {...slot(APP_FOOTER_SLOTS, "links", classNames)} aria-label={tx.links}>
          {links}
        </nav>
      )}
      {version != null && <span {...slot(APP_FOOTER_SLOTS, "version", classNames)}>{version}</span>}
      {children}
    </footer>
  );
}
