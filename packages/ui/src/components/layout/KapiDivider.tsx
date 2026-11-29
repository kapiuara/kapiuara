import type { HTMLAttributes, ReactNode, Ref } from "react";
import { joinClasses } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { DIVIDER_SLOTS } from "./dividerSlots";
import "./KapiDivider.css";

export type KapiDividerOrientation = "horizontal" | "vertical";

/** Partes de `KapiDivider` que acepta `classNames` (hoy sólo `text`, el rótulo del centro). */
export type KapiDividerClassNames = KapiClassNames<"divider">;

/** Atributos nativos (`id`, `style`, `data-*`…) van al separador. */
export type KapiDividerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz del separador. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Dirección de la línea; `vertical` separa elementos en una fila. */
  orientation?: KapiDividerOrientation | undefined;
  /** Texto centrado entre dos líneas (sólo horizontal). */
  label?: ReactNode | undefined;
  /**
   * Línea punteada, para separar grupos DENTRO de una tarjeta (donde la sólida ya separa las
   * tarjetas entre sí): una lista de parámetros, de permisos, una ficha con secciones.
   *
   * Está acá porque desde afuera es una trampa: la línea se dibuja con `background` y
   * `height: 1px`, NO con un borde, así que el `border-top: dashed` que uno escribiría se pinta
   * ENCIMA de la sólida y quedan dos rayas.
   */
  dashed?: boolean | undefined;
  /** Clase del separador. */
  className?: string | undefined;
  /**
   * Clases por parte: `classNames={{ text: "mi-rotulo" }}`, el texto centrado de la forma con
   * `label`. Se suma a las propias, sin reemplazarlas, y la parte lleva `data-slot="divider-text"`.
   */
  classNames?: KapiDividerClassNames | undefined;
};

/** Clases del divisor. Pura y exportada. */
export const dividerClasses = ({
  orientation = "horizontal",
  dashed = false,
  className = ""
}: Pick<KapiDividerProps, "orientation" | "dashed" | "className"> = {}): string =>
  [
    "kapi-divider",
    orientation === "vertical" && "kapi-divider--vertical",
    dashed && "kapi-divider--dashed",
    className
  ]
    .filter(Boolean)
    .join(" ");

/** Separador horizontal (opcionalmente con texto) o vertical. */
export function KapiDivider({
  orientation = "horizontal",
  dashed = false,
  label,
  className,
  classNames,
  ...rest
}: KapiDividerProps) {
  if (orientation === "horizontal" && label != null) {
    // Con texto, `dashed` va en las DOS líneas: la clase del contenedor es la del layout.
    const linea = dividerClasses({ dashed });
    return (
      <div {...rest} role="separator" className={joinClasses("kapi-divider-labeled", className)}>
        <span className={linea} aria-hidden />
        <span {...slot(DIVIDER_SLOTS, "text", classNames)}>{label}</span>
        <span className={linea} aria-hidden />
      </div>
    );
  }
  return (
    <div
      {...rest}
      role="separator"
      aria-orientation={orientation}
      className={dividerClasses({ orientation, dashed, className })}
    />
  );
}
