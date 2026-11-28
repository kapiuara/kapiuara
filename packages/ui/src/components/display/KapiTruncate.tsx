import { useCallback, useEffect, useRef, useState, type HTMLAttributes, type Ref } from "react";
import { KapiTooltip, type KapiTooltipSide } from "../overlays/KapiTooltip";
import { isTruncated } from "./truncateLogic";
import "./KapiTruncate.css";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { TRUNCATE_SLOTS } from "./truncateSlots";

/** Partes de `KapiTruncate` que acepta `classNames` (`root`, `text`). */
export type KapiTruncateClassNames = KapiClassNames<"truncate">;

/** Atributos nativos (`id`, `style`, `data-*`…) van al contenedor; el texto va por `text`. */
export type KapiTruncateProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Texto a mostrar. Es `string` y no `ReactNode` porque el mismo valor es la etiqueta del tooltip. */
  text: string;
  /** Lado preferido del tooltip: se respeta si entra, si no va al opuesto. */
  prefer?: KapiTooltipSide | undefined;
  /**
   * Suma el texto al orden de tabulación para que el tooltip se pueda abrir con teclado. Default `false`:
   * el texto completo ya está en el árbol de accesibilidad, así que un lector de pantalla lo lee entero;
   * el salto de tabulación es sólo para quien ve la pantalla y navega con teclado, y uno por celda
   * inundaría el orden de tabulación de una tabla.
   * @default false
   */
  focusable?: boolean | undefined;
  /** Ref al contenedor. */
  ref?: Ref<HTMLSpanElement> | undefined;
  /** Clases por parte (`root`, `text`). Se suman a las propias. */
  classNames?: KapiTruncateClassNames | undefined;
};

/**
 * Texto de una línea con ellipsis que muestra el texto completo en un tooltip **sólo si de verdad quedó
 * cortado**: sin esa condición el tooltip repetiría algo que ya se lee, que es ruido.
 *
 * Por qué hay dos elementos y se mide cruzado: `KapiTooltip` envuelve a su disparador en un
 * `<span class="kapi-tip">` que es `inline-flex`, o sea shrink-to-fit. Si se midiera el elemento del
 * texto contra su propio padre, montar el tooltip cambiaría el ancho disponible y el resultado se
 * invertiría: truncado → envuelvo → ya no truncado → desenvuelvo → truncado, en bucle. Acá el ancho
 * disponible se lee del contenedor externo (que nunca cambia de forma) y el del contenido es el
 * `scrollWidth` del texto (intrínseco, no depende del padre), así que la medición es estable.
 */
export const KapiTruncate = ({
  text,
  prefer = "top",
  focusable = false,
  className,
  classNames,
  ref,
  ...rest
}: KapiTruncateProps) => {
  const hostRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);

  const measure = useCallback(() => {
    const host = hostRef.current;
    const el = textRef.current;
    if (!host || !el) return;
    setCut(isTruncated(el.scrollWidth, host.clientWidth));
  }, []);

  useEffect(() => {
    measure();
    const host = hostRef.current;
    if (!host || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    return () => ro.disconnect();
  }, [measure, text]);

  // El `tabIndex` va en el texto y no en el envoltorio del tooltip por dos razones: `KapiTooltip` sólo
  // acepta `KapiRootProps` y descartaría el atributo, y el foco pertenece al texto. El `onFocus` del
  // envoltorio igual se dispara, porque los eventos de foco burbujean.
  const body = (
    <span {...slot(TRUNCATE_SLOTS, "text", classNames)} ref={textRef} {...(focusable ? { tabIndex: 0 } : {})}>
      {text}
    </span>
  );

  return (
    <span
      {...rest}
      ref={(node) => {
        hostRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      {...slot(TRUNCATE_SLOTS, "root", classNames, className)}
      data-truncated={cut || undefined}
    >
      {cut ? (
        <KapiTooltip label={text} prefer={prefer} className="kapi-truncate__tip">
          {body}
        </KapiTooltip>
      ) : (
        body
      )}
    </span>
  );
};
