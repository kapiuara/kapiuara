import type { HTMLAttributes } from "react";
import { stackProps, type CapyAlign, type CapyGap } from "./layoutPrimitives";
import "./layout-primitives.css";

export type CapyStackProps = HTMLAttributes<HTMLDivElement> & {
  /** Espacio entre hijos: número = px, string = largo CSS. Default 12px. */
  gap?: CapyGap;
  /** Alineación en el eje horizontal (`align-items`). */
  align?: CapyAlign;
};

/** Pila vertical (flex column). */
export function CapyStack({ gap, align, className, style, children, ...rest }: CapyStackProps) {
  return (
    <div {...rest} {...stackProps({ gap, align, className, style })}>
      {children}
    </div>
  );
}
