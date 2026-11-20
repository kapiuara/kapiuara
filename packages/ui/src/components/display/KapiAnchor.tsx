import type { AnchorHTMLAttributes, CSSProperties, Ref } from "react";
import { renderSlot, type KapiRender, type SlotProps } from "../renderSlot";
import type { KapiLabelsOverride } from "../labelsLogic";
import { DEFAULT_LINK_LABELS, type KapiLinkLabels } from "../locale/linkLabels";
import { useLabels } from "../locale/KapiLocaleProvider";
import { joinClasses } from "../rootProps";
import { textClasses, type KapiTextSize, type KapiTextWeight } from "./textLogic";
import "./typography.css";

/** Subrayado de un link: sólo al pasar el mouse, siempre o nunca. */
export type KapiAnchorUnderline = "hover" | "always" | "never";

export type KapiAnchorProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  /** Ref al `<a>` (o al elemento de `render`). */
  ref?: Ref<HTMLAnchorElement> | undefined;
  /** Tamaño, de la escala `--kapi-fs-*`. Sin `size` el link hereda el del texto que lo rodea. */
  size?: KapiTextSize | undefined;
  /** Peso de la letra. Sin `weight` hereda el del texto que lo rodea. */
  weight?: KapiTextWeight | undefined;
  /**
   * Cuándo se subraya.
   * @default "hover"
   */
  underline?: KapiAnchorUnderline | undefined;
  /**
   * Abre en una pestaña nueva (`target="_blank"` con `rel="noopener noreferrer"`) y se lo avisa a los
   * lectores de pantalla con el texto compartido de la clave `link` del locale.
   */
  newTab?: boolean | undefined;
  /** Textos fijos; `newTab` sale de la clave compartida `link`. */
  labels?: KapiLabelsOverride<KapiLinkLabels> | undefined;
  /**
   * Dibuja OTRO elemento con el aspecto del link: el `<Link>` de tu router. Las clases se unen, los
   * estilos se funden y los handlers corren los dos (primero el tuyo), como en `KapiButton`.
   *
   *   <KapiAnchor render={<Link to="/altas" />}>Altas</KapiAnchor>
   */
  render?: KapiRender | undefined;
};

/** Link de texto del sistema, con `render` para el router y el aviso de «se abre en una pestaña nueva». */
export const KapiAnchor = ({
  size,
  weight,
  underline = "hover",
  newTab = false,
  labels,
  render,
  className,
  target,
  rel,
  style,
  ref,
  children,
  ...rest
}: KapiAnchorProps) => {
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  const nuevaPestana = newTab || target === "_blank";
  const propias: SlotProps = {
    className: joinClasses(
      "kapi-link",
      "kapi-anchor",
      ...textClasses({ size, weight }),
      underline !== "hover" && `kapi-anchor--underline-${underline}`,
      className
    ),
    style: style as CSSProperties | undefined,
    ...rest
  };
  const contenido = (
    <>
      {children}
      {newTab && (
        <>
          {/* El espacio va FUERA del span: dentro de un nodo absoluto se descarta y el nombre accesible
              queda pegado («Doc(se abre…)»). */}{" "}
          <span className="kapi-sr-only">{link.newTab}</span>
        </>
      )}
    </>
  );
  const fijas: SlotProps = {
    ...(nuevaPestana ? { target: "_blank", rel: rel ?? "noopener noreferrer" } : { target, rel }),
    ref,
    children: contenido
  };
  return renderSlot(render, propias, fijas, (props) => <a {...props} />);
};
