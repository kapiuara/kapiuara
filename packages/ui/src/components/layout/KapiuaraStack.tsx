import type { HTMLAttributes } from "react";
import { stackProps, type KapiuaraAlign, type KapiuaraGap } from "./layoutPrimitives";
import "./layout-primitives.css";

export type KapiuaraStackProps = HTMLAttributes<HTMLDivElement> & {
  /** Espacio entre hijos: número = px, string = largo CSS. Default 12px. */
  gap?: KapiuaraGap;
  /** Alineación en el eje horizontal (`align-items`). */
  align?: KapiuaraAlign;
};

/** Pila vertical (flex column). */
export function KapiuaraStack({ gap, align, className, style, children, ...rest }: KapiuaraStackProps) {
  return (
    <div {...rest} {...stackProps({ gap, align, className, style })}>
      {children}
    </div>
  );
}
