import type { HTMLAttributes, ReactNode, Ref } from "react";
import { X } from "lucide-react";
import { tagClasses, type KapiTagSize, type KapiTagTone } from "./tagLogic";
import { useToneLook } from "../../hooks/useToneFamilies";
import type { KapiFamilyTone } from "../tone";
import "./display.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { TAG_SLOTS } from "./tagSlots";

/** Glifo de la X de quitar por paso (px). */
const TAG_REMOVE_ICON: Record<KapiTagSize, number> = { xs: 10, sm: 11, md: 13, lg: 14, xl: 15 };

/** Partes de `KapiTag` que acepta `classNames` (`root`, `icon`, `text`, `remove`). */
export type KapiTagClassNames = KapiClassNames<"tag">;

export type KapiTagProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Ref al `<span>` del tag. */
  ref?: Ref<HTMLSpanElement> | undefined;
  /** Rol semántico (color), o una familia propia de la app declarada en `toneFamilies`. */
  tone?: KapiTagTone | KapiFamilyTone | undefined;
  /** Tamaño: `xs` · `sm` · `md` · `lg` · `xl`. @default "md" */
  size?: KapiTagSize | undefined;
  /** Ícono decorativo a la izquierda del texto. */
  icon?: ReactNode | undefined;
  /** Si viene, se muestra un botón × que lo invoca. */
  onRemove?: (() => void) | undefined;
  /** Etiqueta accesible del botón ×. Gana sobre `labels.remove`. */
  removeLabel?: string | undefined;
  /** Textos fijos (clave `tag`). */
  labels?: KapiLabelsOverride<KapiTagLabels> | undefined;
  /** Texto del tag. */
  children?: ReactNode | undefined;
  /** Clases por parte (`root`, `icon`, `text`, `remove`). Se suman a las propias. */
  classNames?: KapiTagClassNames | undefined;
};

export type KapiTagLabels = {
  /** Nombre accesible del botón ×. */
  remove: string;
};

export const DEFAULT_TAG_LABELS: KapiTagLabels = { remove: "Quitar" };

/** Chip de etiqueta (filtros, categorías). A diferencia del badge, puede quitarse. */
export function KapiTag({
  tone = "neutral",
  size = "md",
  icon,
  onRemove,
  removeLabel,
  labels,
  className,
  classNames,
  style,
  children,
  ...rest
}: KapiTagProps) {
  const tx = useLabels("tag", DEFAULT_TAG_LABELS, labels);
  // Una familia registrada llega como variables locales; una sin registrar avisa y cae al default.
  const family = useToneLook("KapiTag", tone);
  return (
    <span
      {...slot(
        TAG_SLOTS,
        "root",
        classNames,
        tagClasses({ tone: family.tone, size, removable: !!onRemove, className })
      )}
      // El `style` del consumidor va DESPUÉS: gana sobre el de la familia.
      style={family.style ? { ...family.style, ...style } : style}
      {...rest}
    >
      {icon != null && (
        <span {...slot(TAG_SLOTS, "icon", classNames)} aria-hidden>
          {icon}
        </span>
      )}
      <span {...slot(TAG_SLOTS, "text", classNames)}>{children}</span>
      {onRemove && (
        <button
          type="button"
          {...slot(TAG_SLOTS, "remove", classNames)}
          aria-label={removeLabel ?? tx.remove}
          onClick={onRemove}
        >
          <X size={TAG_REMOVE_ICON[size] ?? 13} strokeWidth={2.4} aria-hidden />
        </button>
      )}
    </span>
  );
}
