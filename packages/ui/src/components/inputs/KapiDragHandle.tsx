import type { ButtonHTMLAttributes, Ref } from "react";
import { GripVertical } from "lucide-react";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { joinClasses } from "../rootProps";
import { KapiIconButton } from "./KapiIconButton";
import "./KapiDragHandle.css";

/** Textos de `KapiDragHandle`. */
export type KapiDragHandleLabels = {
  /** Nombre accesible del asa (no tiene texto visible). */
  label: string;
};

export const DEFAULT_DRAG_HANDLE_LABELS: KapiDragHandleLabels = {
  label: "Reordenar"
};

/**
 * Atributos nativos van al `<button>`. Los `attributes` y `listeners` de dnd-kit (o de cualquier
 * librería de orden) se esparcen tal cual: `{...attributes} {...listeners}`.
 */
export type KapiDragHandleProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Ref al `<button>` (el `setActivatorNodeRef` de dnd-kit). */
  ref?: Ref<HTMLButtonElement> | undefined;
  /** Textos propios (`label`, el nombre accesible); `aria-label` también gana. */
  labels?: KapiLabelsOverride<KapiDragHandleLabels> | undefined;
};

/**
 * El asa para arrastrar y reordenar: un botón de ícono (grip) sin fondo, con el cursor de agarrar y
 * `touch-action: none`, que es lo que necesita el sensor de puntero de dnd-kit para que un dedo
 * reordene en vez de scrollear la página. La librería de orden la trae la app; el asa no depende de
 * ninguna.
 *
 * ```tsx
 * const { attributes, listeners, setActivatorNodeRef } = useSortable({ id });
 * <KapiDragHandle ref={setActivatorNodeRef} {...attributes} {...listeners} />
 * ```
 */
export function KapiDragHandle({
  labels,
  className,
  ref,
  "aria-label": ariaLabel,
  ...rest
}: KapiDragHandleProps) {
  const tx = useLabels("dragHandle", DEFAULT_DRAG_HANDLE_LABELS, labels);
  return (
    <KapiIconButton
      {...rest}
      aria-label={ariaLabel ?? tx.label}
      ref={ref}
      variant="ghost"
      tone="neutral"
      icon={<GripVertical size={18} aria-hidden="true" />}
      className={joinClasses("kapi-draghandle", className)}
    />
  );
}
