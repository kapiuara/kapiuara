import type { HTMLAttributes } from "react";
import { stackProps, type KapiAlign, type KapiGap } from "./layoutPrimitives";
import "./layout-primitives.css";

export type KapiStackProps = HTMLAttributes<HTMLDivElement> & {
  /** Espacio entre hijos: número = px, string = largo CSS. Default 12px. */
  gap?: KapiGap;
  /** Alineación en el eje horizontal (`align-items`). */
  align?: KapiAlign;
};

/** Pila vertical (flex column). */
export function KapiStack({ gap, align, className, style, children, ...rest }: KapiStackProps) {
  return (
    <div {...rest} {...stackProps({ gap, align, className, style })}>
      {children}
    </div>
  );
}
