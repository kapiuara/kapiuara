import type { HTMLAttributes, ReactNode, Ref } from "react";
import { joinClasses } from "../rootProps";
import "./KapiDivider.css";

export type KapiDividerOrientation = "horizontal" | "vertical";

/** Atributos nativos (`id`, `style`, `data-*`…) van al separador. */
export type KapiDividerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Ref al `<div>` raíz del separador. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Dirección de la línea; `vertical` separa elementos en una fila. */
  orientation?: KapiDividerOrientation | undefined;
  /** Texto centrado entre dos líneas (sólo horizontal). */
  label?: ReactNode | undefined;
  /** Clase del separador. */
  className?: string | undefined;
};

/** Clases del divisor. Pura y exportada. */
export const dividerClasses = ({
  orientation = "horizontal",
  className = ""
}: Pick<KapiDividerProps, "orientation" | "className"> = {}): string =>
  ["kapi-divider", orientation === "vertical" && "kapi-divider--vertical", className]
    .filter(Boolean)
    .join(" ");

/** Separador horizontal (opcionalmente con texto) o vertical. */
export function KapiDivider({ orientation = "horizontal", label, className, ...rest }: KapiDividerProps) {
  if (orientation === "horizontal" && label != null) {
    return (
      <div {...rest} role="separator" className={joinClasses("kapi-divider-labeled", className)}>
        <span className="kapi-divider" aria-hidden />
        <span className="kapi-divider-labeled__text">{label}</span>
        <span className="kapi-divider" aria-hidden />
      </div>
    );
  }
  return (
    <div
      {...rest}
      role="separator"
      aria-orientation={orientation}
      className={dividerClasses({ orientation, className })}
    />
  );
}
