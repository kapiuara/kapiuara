import type { HTMLAttributes, ReactNode } from "react";
import { joinClasses } from "../rootProps";
import "./CapyDivider.css";

export type CapyDividerOrientation = "horizontal" | "vertical";

/** Atributos nativos (`id`, `style`, `data-*`…) van al separador. */
export type CapyDividerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Dirección de la línea; `vertical` separa elementos en una fila. */
  orientation?: CapyDividerOrientation | undefined;
  /** Texto centrado entre dos líneas (sólo horizontal). */
  label?: ReactNode | undefined;
  /** Clase del separador. */
  className?: string | undefined;
};

/** Clases del divisor. Pura y exportada. */
export const dividerClasses = ({
  orientation = "horizontal",
  className = ""
}: Pick<CapyDividerProps, "orientation" | "className"> = {}): string =>
  ["capy-divider", orientation === "vertical" && "capy-divider--vertical", className]
    .filter(Boolean)
    .join(" ");

/** Separador horizontal (opcionalmente con texto) o vertical. */
export function CapyDivider({ orientation = "horizontal", label, className, ...rest }: CapyDividerProps) {
  if (orientation === "horizontal" && label != null) {
    return (
      <div {...rest} role="separator" className={joinClasses("capy-divider-labeled", className)}>
        <span className="capy-divider" aria-hidden />
        <span className="capy-divider-labeled__text">{label}</span>
        <span className="capy-divider" aria-hidden />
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
