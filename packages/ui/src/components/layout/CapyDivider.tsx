import type { ReactNode } from "react";
import "./CapyDivider.css";

export type CapyDividerOrientation = "horizontal" | "vertical";

export type CapyDividerProps = {
  orientation?: CapyDividerOrientation;
  /** Texto centrado entre dos líneas (sólo horizontal). */
  label?: ReactNode;
  className?: string;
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
export function CapyDivider({ orientation = "horizontal", label, className }: CapyDividerProps) {
  if (orientation === "horizontal" && label != null) {
    return (
      <div role="separator" className={["capy-divider-labeled", className].filter(Boolean).join(" ")}>
        <span className="capy-divider" aria-hidden />
        <span className="capy-divider-labeled__text">{label}</span>
        <span className="capy-divider" aria-hidden />
      </div>
    );
  }
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={dividerClasses({ orientation, className })}
    />
  );
}

export default CapyDivider;
