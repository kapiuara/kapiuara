import type { HTMLAttributes, ReactNode } from "react";
import { X } from "lucide-react";
import { tagClasses, type CapyTagSize, type CapyTagTone } from "./tagLogic";
import "./display.css";
import { useLabels } from "../locale/CapyLocaleProvider";

export type CapyTagProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Rol semántico (color). */
  tone?: CapyTagTone;
  /** Tamaño: `sm` · `md`. */
  size?: CapyTagSize;
  /** Ícono decorativo a la izquierda del texto. */
  icon?: ReactNode;
  /** Si viene, se muestra un botón × que lo invoca. */
  onRemove?: () => void;
  /** Etiqueta accesible del botón ×. Gana sobre `labels.remove`. */
  removeLabel?: string;
  /** Textos fijos (clave `tag`). */
  labels?: Partial<CapyTagLabels>;
  /** Texto del tag. */
  children?: ReactNode;
};

export type CapyTagLabels = {
  /** Nombre accesible del botón ×. */
  remove: string;
};

export const DEFAULT_TAG_LABELS: CapyTagLabels = { remove: "Quitar" };

/** Chip de etiqueta (filtros, categorías). A diferencia del badge, puede quitarse. */
export function CapyTag({
  tone = "neutral",
  size = "md",
  icon,
  onRemove,
  removeLabel,
  labels,
  className,
  children,
  ...rest
}: CapyTagProps) {
  const tx = useLabels("tag", DEFAULT_TAG_LABELS, labels);
  return (
    <span className={tagClasses({ tone, size, removable: !!onRemove, className })} {...rest}>
      {icon != null && (
        <span className="capy-tag__icon" aria-hidden>
          {icon}
        </span>
      )}
      <span className="capy-tag__text">{children}</span>
      {onRemove && (
        <button
          type="button"
          className="capy-tag__remove"
          aria-label={removeLabel ?? tx.remove}
          onClick={onRemove}
        >
          <X size={size === "sm" ? 11 : 13} strokeWidth={2.4} aria-hidden />
        </button>
      )}
    </span>
  );
}
