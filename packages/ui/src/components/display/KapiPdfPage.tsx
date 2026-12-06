import type { HTMLAttributes, Ref } from "react";
import { joinClasses } from "../rootProps";
import "./KapiPdfPage.css";

/** Atributos nativos (`hidden`, `id`, `data-*`…) van al envoltorio de la página. */
export type KapiPdfPageProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al envoltorio. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Ref al `<canvas>` donde pdf.js dibuja la página (`page.render({ canvas })`). */
  canvasRef?: Ref<HTMLCanvasElement> | undefined;
  /**
   * Ref a la capa de texto (el `container` de `new TextLayer(…)` de pdf.js). Hay que publicar en ella
   * `--total-scale-factor` con la escala del viewport en px CSS, como pide pdf.js.
   */
  textLayerRef?: Ref<HTMLDivElement> | undefined;
  /** Nombre accesible del canvas («Página 3 de 12»). */
  canvasLabel?: string | undefined;
};

/**
 * Una página de PDF dibujada por pdf.js: el canvas como una hoja de papel sobre el fondo, y encima la
 * capa de texto transparente en la misma posición que los glifos, para seleccionar y copiar. Es el
 * equivalente mínimo de las reglas `.textLayer` de `pdf_viewer.css`, con los tokens. La librería no
 * depende de pdf.js: la app trae pdf.js y dibuja en las dos refs.
 *
 * ```tsx
 * <KapiPdfPage canvasRef={canvas} textLayerRef={capa} canvasLabel={`Página ${n} de ${total}`} />
 * ```
 */
export function KapiPdfPage({
  canvasRef,
  textLayerRef,
  canvasLabel,
  className,
  ref,
  ...rest
}: KapiPdfPageProps) {
  return (
    <div {...rest} ref={ref} className={joinClasses("kapi-pdfpage", className)}>
      <canvas ref={canvasRef} className="kapi-pdfpage__canvas" aria-label={canvasLabel} />
      <div ref={textLayerRef} className="kapi-pdfpage__text" />
    </div>
  );
}
