import type { HTMLAttributes, ReactNode } from "react";
import { X } from "lucide-react";
import { tagClasses, type CapyTagSize, type CapyTagTone } from "./tagLogic";
import "./display.css";

export type CapyTagProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  tone?: CapyTagTone;
  size?: CapyTagSize;
  icon?: ReactNode;
  /** Si viene, se muestra un botón × que lo invoca. */
  onRemove?: () => void;
  /** Etiqueta accesible del botón ×. */
  removeLabel?: string;
  children?: ReactNode;
};

/** Chip de etiqueta (filtros, categorías). A diferencia del badge, puede quitarse. */
export function CapyTag({
  tone = "neutral",
  size = "md",
  icon,
  onRemove,
  removeLabel = "Quitar",
  className,
  children,
  ...rest
}: CapyTagProps) {
  return (
    <span className={tagClasses({ tone, size, removable: !!onRemove, className })} {...rest}>
      {icon != null && (
        <span className="capy-tag__icon" aria-hidden>
          {icon}
        </span>
      )}
      <span className="capy-tag__text">{children}</span>
      {onRemove && (
        <button type="button" className="capy-tag__remove" aria-label={removeLabel} onClick={onRemove}>
          <X size={size === "sm" ? 11 : 13} strokeWidth={2.4} aria-hidden />
        </button>
      )}
    </span>
  );
}

export default CapyTag;
