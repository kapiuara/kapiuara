import type { CSSProperties, HTMLAttributes, Ref } from "react";
import { joinClasses } from "../rootProps";
import { lengthValue } from "../layout/layoutPrimitives";
import "./KapiImageFrame.css";

/** Dónde queda la imagen dentro del marco cuando sobra lugar. */
export type KapiImageFramePosition = "start" | "center";

/** Atributos nativos (`id`, `aria-*`, `data-*`…) van al marco. */
export type KapiImageFrameProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al marco. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** La imagen. Sin `src` el marco se dibuja vacío (la vista previa de algo que todavía no se cargó). */
  src?: string | undefined;
  /** Texto alternativo. `""` si es decorativa (la vista previa de un logo que ya se nombra al lado). */
  alt: string;
  /** Ancho del marco: número = px o largo CSS. @default 160 */
  width?: number | string | undefined;
  /** Alto del marco: número = px o largo CSS. @default 48 */
  height?: number | string | undefined;
  /** Dónde queda la imagen cuando sobra lugar. Siempre entera (`contain`). @default "start" */
  position?: KapiImageFramePosition | undefined;
};

/**
 * Una imagen en un marco de medida fija, con borde, radio y el fondo de la tarjeta: la vista previa
 * de un logo o de una miniatura que se va a publicar. La imagen se ve entera (`contain`), apoyada al
 * inicio o centrada. Para verla sobre fondo oscuro, envolvela en un `KapiRoot theme="dark"`.
 */
export function KapiImageFrame({
  src,
  alt,
  width = 160,
  height = 48,
  position = "start",
  className,
  style,
  ref,
  ...rest
}: KapiImageFrameProps) {
  const medidas = {
    "--kapi-imageframe-w": lengthValue(width),
    "--kapi-imageframe-h": lengthValue(height),
    ...style
  } as CSSProperties;
  return (
    <div
      {...rest}
      ref={ref}
      className={joinClasses(
        "kapi-imageframe",
        position === "center" && "kapi-imageframe--center",
        className
      )}
      style={medidas}
    >
      {src !== undefined && src !== "" && <img className="kapi-imageframe__img" src={src} alt={alt} />}
    </div>
  );
}
