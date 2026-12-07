import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { joinClasses } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import type { KapiTone } from "../tone";
import { lengthValue } from "../layout/layoutPrimitives";
import { resolveHeight, type KapiHeight } from "../scaleLogic";
import { FLOW_NODE_SLOTS } from "./flowNodeSlots";
import "./KapiFlow.css";

/*
 * Piezas para vestir un diagrama de React Flow (`@xyflow/react`) con los tokens: el marco, el nodo y
 * la etiqueta de una arista. La librería NO depende de React Flow: estas piezas dibujan HTML propio
 * y el CSS del marco apunta a las clases públicas de React Flow (`react-flow__*`) y a sus variables
 * (`--xy-*`), que son su contrato de estilos. Claro y oscuro salen solos de los tokens.
 */

/** Fondo del marco: la tarjeta o la superficie. */
export type KapiFlowFrameSurface = "card" | "surface";

/** Atributos nativos van al marco. */
export type KapiFlowFrameProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref al marco. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Alto del marco (React Flow llena a su contenedor): un nombre de uso (`"panel"` dentro de una
   * tarjeta, `"viewer"` el diagrama principal de la página); número = px o largo CSS, en desuso.
   * @default "min(60vh, 520px)"
   */
  height?: KapiHeight | undefined;
  /** Fondo del lienzo. @default "card" */
  surface?: KapiFlowFrameSurface | undefined;
};

/**
 * El marco de un diagrama: borde, radio y alto, y adentro React Flow vestido con los tokens (fondo y
 * puntos, controles, minimapa, asas y aristas). El `<ReactFlow>` de la app va de hijo.
 *
 * ```tsx
 * <KapiFlowFrame height="min(52vh, 460px)" aria-label="Circuito del acta">
 *   <ReactFlow nodes={nodos} edges={aristas} nodeTypes={tipos} />
 * </KapiFlowFrame>
 * ```
 */
export function KapiFlowFrame({
  height,
  surface = "card",
  className,
  style,
  ref,
  ...rest
}: KapiFlowFrameProps) {
  return (
    <div
      {...rest}
      ref={ref}
      className={joinClasses("kapi-flow", surface === "surface" && "kapi-flow--surface", className)}
      style={
        height === undefined ? style : ({ "--kapi-flow-h": resolveHeight(height), ...style } as CSSProperties)
      }
    />
  );
}

/** Dónde va la franja de color del nodo. */
export type KapiFlowNodeStripe = "top" | "start";

/** Cuánto se apaga un nodo que no es parte de lo que se mira. */
export type KapiFlowNodeDim = "soft" | "strong";

/** Tamaños con nombre de un nodo: `sm` 144×56, `md` 176×66 (título y subtítulo de un estado), `lg` 220×80. */
export type KapiFlowNodeSize = "sm" | "md" | "lg";

/**
 * Los píxeles de cada tamaño de nodo, para el que acomoda el diagrama (dagre, elk) y necesita el
 * mismo número que dibuja el nodo: `KAPI_FLOW_NODE_SIZE.md.width`.
 */
export const KAPI_FLOW_NODE_SIZE: Readonly<Record<KapiFlowNodeSize, { width: number; height: number }>> = {
  sm: { width: 144, height: 56 },
  md: { width: 176, height: 66 },
  lg: { width: 220, height: 80 }
};

/** Partes de `KapiFlowNode` que acepta `classNames`. */
export type KapiFlowNodeClassNames = KapiClassNames<"flowNode">;

/** Atributos nativos van a la caja del nodo. */
export type KapiFlowNodeProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  /** Ref a la caja del nodo. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** El nombre del nodo, en una línea (se corta con «…»). */
  title: ReactNode;
  /** La línea de abajo, en gris (una fecha, un responsable). */
  subtitle?: ReactNode;
  /** Ícono antes del título; toma el color de `tone`. */
  icon?: ReactNode;
  /** Lo que va al final de la fila del título (un badge, una cantidad). */
  aside?: ReactNode;
  /** Color del estado: la franja y el ícono. Sin `tone`, el gris de los controles. */
  tone?: KapiTone | undefined;
  /** Dónde va la franja del color del estado. @default "top" */
  stripe?: KapiFlowNodeStripe | undefined;
  /** Color del borde entero, para un rol que no es el estado (requisito, dependiente). La franja no cambia. */
  outline?: KapiTone | undefined;
  /** El nodo elegido o actual: borde y anillo del primario. Gana sobre `outline`. */
  selected?: boolean | undefined;
  /**
   * Apagado: `soft` (lo que falta) lava la franja y el borde; `strong` (lo descartado o lo que no es
   * parte de la cadena) además los vuelve punteados y apaga el título a `--kapi-muted`. El texto
   * nunca baja de AA: se apaga el dibujo, no la opacidad del nodo.
   */
  dim?: KapiFlowNodeDim | undefined;
  /**
   * Tamaño con nombre de la caja (`KAPI_FLOW_NODE_SIZE` tiene sus píxeles, para el layout). Sin esto
   * ni `width`/`height`, llena el nodo de React Flow.
   */
  size?: KapiFlowNodeSize | undefined;
  /** Ancho de la caja (número = px o largo CSS), en desuso: mejor `size`. Gana sobre `size`. */
  width?: number | string | undefined;
  /** Alto de la caja (número = px o largo CSS), en desuso: mejor `size`. Gana sobre `size`. */
  height?: number | string | undefined;
  /** Clases por parte (`root`, `head`, `icon`, `title`, `aside`, `subtitle`). */
  classNames?: KapiFlowNodeClassNames | undefined;
};

/**
 * El nodo de un diagrama: una tarjeta chica con una franja del color del estado (arriba o al
 * inicio), el título en una línea y un subtítulo en gris. Las asas (`<Handle>`) de React Flow van de
 * hijos y toman el aspecto del marco.
 */
export function KapiFlowNode({
  title,
  subtitle,
  icon,
  aside,
  tone,
  stripe = "top",
  outline,
  selected = false,
  dim,
  size,
  width: widthAsked,
  height: heightAsked,
  classNames,
  className,
  style,
  children,
  ref,
  ...rest
}: KapiFlowNodeProps) {
  const width = widthAsked ?? (size === undefined ? undefined : KAPI_FLOW_NODE_SIZE[size].width);
  const height = heightAsked ?? (size === undefined ? undefined : KAPI_FLOW_NODE_SIZE[size].height);
  const medidas = {
    ...(width === undefined ? {} : { "--kapi-flownode-w": lengthValue(width) }),
    ...(height === undefined ? {} : { "--kapi-flownode-h": lengthValue(height) })
  };
  return (
    <div
      {...rest}
      ref={ref}
      {...slot(
        FLOW_NODE_SLOTS,
        "root",
        classNames,
        `kapi-flownode--stripe-${stripe}`,
        tone !== undefined && `kapi-flownode--${tone}`,
        outline !== undefined && `kapi-flownode--outline-${outline}`,
        selected && "kapi-flownode--selected",
        dim !== undefined && `kapi-flownode--dim-${dim}`,
        className
      )}
      style={{ ...medidas, ...style } as CSSProperties}
    >
      {children}
      <div {...slot(FLOW_NODE_SLOTS, "head", classNames)}>
        {icon != null && (
          <span {...slot(FLOW_NODE_SLOTS, "icon", classNames)} aria-hidden="true">
            {icon}
          </span>
        )}
        <span {...slot(FLOW_NODE_SLOTS, "title", classNames)}>{title}</span>
        {aside != null && <span {...slot(FLOW_NODE_SLOTS, "aside", classNames)}>{aside}</span>}
      </div>
      {subtitle != null && <span {...slot(FLOW_NODE_SLOTS, "subtitle", classNames)}>{subtitle}</span>}
    </div>
  );
}

/** Atributos nativos van a la etiqueta. */
export type KapiFlowEdgeLabelProps = HTMLAttributes<HTMLDivElement> & {
  /** Ref a la etiqueta. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Coordenada x del centro de la etiqueta en el lienzo (`labelX` de `getBezierPath`). */
  x: number;
  /** Coordenada y del centro de la etiqueta en el lienzo (`labelY`). */
  y: number;
  /** Corrimiento vertical en px, para separar dos etiquetas sobre la misma arista. @default 0 */
  offsetY?: number | undefined;
  /** Color del borde: el de la arista. Sin `tone`, el gris de las aristas. */
  tone?: KapiTone | undefined;
  /** Apagada, como una arista pendiente: el borde punteado; el texto sigue en AA. */
  dim?: boolean | undefined;
};

/**
 * La etiqueta de una arista, para el `EdgeLabelRenderer` de React Flow: una píldora con el texto,
 * centrada en la coordenada que calcula la arista. La posición la pone el componente (cambia en cada
 * render), así la app no escribe estilos en línea. Lleva `nodrag nopan` para que se pueda seleccionar.
 */
export function KapiFlowEdgeLabel({
  x,
  y,
  offsetY = 0,
  tone,
  dim = false,
  className,
  style,
  ref,
  ...rest
}: KapiFlowEdgeLabelProps) {
  return (
    <div
      {...rest}
      ref={ref}
      className={joinClasses(
        "nodrag nopan kapi-flowlabel",
        tone !== undefined && `kapi-flow-edge--${tone}`,
        dim && "kapi-flowlabel--dim",
        className
      )}
      style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y + offsetY}px)`, ...style }}
    />
  );
}
