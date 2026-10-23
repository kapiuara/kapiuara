import type { HTMLAttributes, ReactNode } from "react";
import { X } from "lucide-react";
import { tagClasses, type KapiuaraTagSize, type KapiuaraTagTone } from "./tagLogic";
import "./display.css";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type KapiuaraTagProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Rol semántico (color). */
  tone?: KapiuaraTagTone | undefined;
  /** Tamaño: `sm` · `md`. */
  size?: KapiuaraTagSize | undefined;
  /** Ícono decorativo a la izquierda del texto. */
  icon?: ReactNode | undefined;
  /** Si viene, se muestra un botón × que lo invoca. */
  onRemove?: (() => void) | undefined;
  /** Etiqueta accesible del botón ×. Gana sobre `labels.remove`. */
  removeLabel?: string | undefined;
  /** Textos fijos (clave `tag`). */
  labels?: KapiuaraLabelsOverride<KapiuaraTagLabels> | undefined;
  /** Texto del tag. */
  children?: ReactNode | undefined;
};

export type KapiuaraTagLabels = {
  /** Nombre accesible del botón ×. */
  remove: string;
};

export const DEFAULT_TAG_LABELS: KapiuaraTagLabels = { remove: "Quitar" };

/** Chip de etiqueta (filtros, categorías). A diferencia del badge, puede quitarse. */
export function KapiuaraTag({
  tone = "neutral",
  size = "md",
  icon,
  onRemove,
  removeLabel,
  labels,
  className,
  children,
  ...rest
}: KapiuaraTagProps) {
  const tx = useLabels("tag", DEFAULT_TAG_LABELS, labels);
  return (
    <span className={tagClasses({ tone, size, removable: !!onRemove, className })} {...rest}>
      {icon != null && (
        <span className="kapiuara-tag__icon" aria-hidden>
          {icon}
        </span>
      )}
      <span className="kapiuara-tag__text">{children}</span>
      {onRemove && (
        <button
          type="button"
          className="kapiuara-tag__remove"
          aria-label={removeLabel ?? tx.remove}
          onClick={onRemove}
        >
          <X size={size === "sm" ? 11 : 13} strokeWidth={2.4} aria-hidden />
        </button>
      )}
    </span>
  );
}
