import type { HTMLAttributes, ReactNode } from "react";
import { joinClasses } from "../rootProps";
import "./KapiuaraDivider.css";

export type KapiuaraDividerOrientation = "horizontal" | "vertical";

/** Atributos nativos (`id`, `style`, `data-*`…) van al separador. */
export type KapiuaraDividerProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Dirección de la línea; `vertical` separa elementos en una fila. */
  orientation?: KapiuaraDividerOrientation | undefined;
  /** Texto centrado entre dos líneas (sólo horizontal). */
  label?: ReactNode | undefined;
  /** Clase del separador. */
  className?: string | undefined;
};

/** Clases del divisor. Pura y exportada. */
export const dividerClasses = ({
  orientation = "horizontal",
  className = ""
}: Pick<KapiuaraDividerProps, "orientation" | "className"> = {}): string =>
  ["kapiuara-divider", orientation === "vertical" && "kapiuara-divider--vertical", className]
    .filter(Boolean)
    .join(" ");

/** Separador horizontal (opcionalmente con texto) o vertical. */
export function KapiuaraDivider({
  orientation = "horizontal",
  label,
  className,
  ...rest
}: KapiuaraDividerProps) {
  if (orientation === "horizontal" && label != null) {
    return (
      <div {...rest} role="separator" className={joinClasses("kapiuara-divider-labeled", className)}>
        <span className="kapiuara-divider" aria-hidden />
        <span className="kapiuara-divider-labeled__text">{label}</span>
        <span className="kapiuara-divider" aria-hidden />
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
