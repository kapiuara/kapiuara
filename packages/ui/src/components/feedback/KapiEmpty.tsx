import type { HTMLAttributes, ReactNode, Ref } from "react";
import { RotateCw } from "lucide-react";
import { KapiButton } from "../inputs/KapiButton";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import type { KapiTone } from "../tone";
import { STATUS_TONE_ICONS } from "../toneIcons";
import { EMPTY_SLOTS } from "./emptySlots";
import "./KapiEmpty.css";

/** Partes de `KapiEmpty` que acepta `classNames` (`root`, `icon`, `title`, `description`, `action`). */
export type KapiEmptyClassNames = KapiClassNames<"empty">;

/** Tonos de `KapiEmpty`: `neutral` (no hay nada) o `danger` (no se pudo cargar). */
export type KapiEmptyTone = Extract<KapiTone, "neutral" | "danger">;

/** Textos de `KapiEmpty`; se pisan con `labels` o el `KapiLocaleProvider`. */
export type KapiEmptyLabels = {
  /** Texto del botón que dibuja `onRetry`. */
  retry: string;
};

export const DEFAULT_EMPTY_LABELS: KapiEmptyLabels = {
  retry: "Reintentar"
};

export type KapiEmptyProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  /** Ref al `<div>` raíz del estado vacío. */
  ref?: Ref<HTMLDivElement> | undefined;
  /**
   * Ícono o ilustración (se muestra en un círculo suave). Con `tone="danger"` y sin ícono va el del
   * tono; `null` lo oculta.
   */
  icon?: ReactNode;
  /** Título del estado vacío. */
  title: ReactNode;
  /** Texto secundario bajo el título (qué pasó o qué hacer). */
  description?: ReactNode;
  /** Acción principal (típicamente un `KapiButton`). Con `onRetry`, va antes del «Reintentar». */
  action?: ReactNode;
  /**
   * `danger` es el estado de error que reemplaza a lo que no se pudo cargar: el círculo del ícono
   * toma el color de peligro y la raíz se anuncia como `role="alert"` (un `role` propio gana).
   * @default "neutral"
   */
  tone?: KapiEmptyTone | undefined;
  /**
   * Dibuja un botón «Reintentar» que la llama. Es el error con reintento que las pantallas armaban
   * a mano con un `KapiAlert`.
   */
  onRetry?: (() => void) | undefined;
  /**
   * El reintento está en curso: el botón queda `loading` (conserva el foco, marca `aria-busy` y no
   * vuelve a llamar a `onRetry`).
   * @default false
   */
  retrying?: boolean | undefined;
  /** Textos propios; pisan los del `KapiLocaleProvider` y los defaults. */
  labels?: KapiLabelsOverride<KapiEmptyLabels> | undefined;
  /** Clases por parte (`root`, `icon`, `title`, `description`, `action`). Se suman a las propias. */
  classNames?: KapiEmptyClassNames | undefined;
};

const DangerIcon = STATUS_TONE_ICONS.danger;

/**
 * Estado vacío: ícono, título, descripción y acción opcionales, centrados. Con `tone="danger"` y
 * `onRetry` es el estado de error con reintento de una lista o una sección que no cargó.
 */
export function KapiEmpty({
  icon,
  title,
  description,
  action,
  tone = "neutral",
  onRetry,
  retrying = false,
  labels,
  className,
  classNames,
  role,
  ...rest
}: KapiEmptyProps) {
  const tx = useLabels("empty", DEFAULT_EMPTY_LABELS, labels);
  const danger = tone === "danger";
  const shownIcon =
    icon === undefined && danger ? <DangerIcon size={26} strokeWidth={2} aria-hidden="true" /> : icon;
  return (
    <div
      {...rest}
      {...slot(EMPTY_SLOTS, "root", classNames, danger && "kapi-empty--danger", className)}
      role={role ?? (danger ? "alert" : undefined)}
    >
      {shownIcon != null && (
        <div {...slot(EMPTY_SLOTS, "icon", classNames)} aria-hidden>
          {shownIcon}
        </div>
      )}
      <div {...slot(EMPTY_SLOTS, "title", classNames)}>{title}</div>
      {description != null && <div {...slot(EMPTY_SLOTS, "description", classNames)}>{description}</div>}
      {(action != null || onRetry) && (
        <div {...slot(EMPTY_SLOTS, "action", classNames)}>
          {action}
          {onRetry && (
            <KapiButton
              icon={<RotateCw size={16} strokeWidth={2} aria-hidden="true" />}
              loading={retrying}
              onClick={onRetry}
            >
              {tx.retry}
            </KapiButton>
          )}
        </div>
      )}
    </div>
  );
}
