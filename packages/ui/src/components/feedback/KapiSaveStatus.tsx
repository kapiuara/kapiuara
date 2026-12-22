import type { KapiClassNames } from "../slotCatalog";
import type { HTMLAttributes, Ref } from "react";
import { Check, CircleAlert, CloudOff } from "lucide-react";
import { formatRelativeTime, isoDateTime } from "../../hooks/dateFormat";
import { KapiButton } from "../inputs/KapiButton";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useKapiFormatLocale, useLabels } from "../locale/KapiLocaleProvider";
import { slot } from "../slotsLogic";
import { SAVE_STATUS_SLOTS } from "./saveStatusSlots";
import "./KapiSaveStatus.css";

/** Estado del guardado automático de un borrador. */
export type KapiSaveStatusValue = "idle" | "saving" | "saved" | "error" | "offline";

/** Partes de `KapiSaveStatus` que acepta `classNames` (`root`, `icon`, `text`, `time`, `retry`). */
export type KapiSaveStatusClassNames = KapiClassNames<"saveStatus">;

export type KapiSaveStatusLabels = {
  /** Mientras se guarda. */
  saving: string;
  /** Guardado; si hay `savedAt`, el tiempo relativo va después («Guardado hace 5 minutos»). */
  saved: string;
  /** El guardado falló. */
  error: string;
  /** Botón que reintenta el guardado, en `error`. */
  retry: string;
  /** Sin conexión: el guardado queda pendiente. */
  offline: string;
};

export const DEFAULT_SAVE_STATUS_LABELS: KapiSaveStatusLabels = {
  saving: "Guardando…",
  saved: "Guardado",
  error: "No se pudo guardar",
  retry: "Reintentar",
  offline: "Sin conexión: se guarda cuando vuelvas"
};

/** Atributos nativos (`id`, `style`, `data-*`…) van a la región; `role="status"` es propio. */
export type KapiSaveStatusProps = Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
  /** Ref al `<div>` raíz, la región viva. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Clases por parte (`root`, `icon`, `text`, `time`, `retry`). Se suman a las propias. */
  classNames?: KapiSaveStatusClassNames | undefined;
  /** Estado del guardado. `idle` no dibuja nada, pero deja la región montada para anunciar el próximo cambio. */
  status: KapiSaveStatusValue;
  /** Cuándo se guardó por última vez. En `saved` se muestra como tiempo relativo. */
  savedAt?: Date | number | undefined;
  /**
   * Momento contra el que se calcula el tiempo relativo: fíjalo en tests y capturas. El texto se
   * recalcula en cada render, no con un reloj propio. @default new Date()
   */
  now?: Date | undefined;
  /** Con esta prop, `error` dibuja el botón «Reintentar», que la llama. */
  onRetry?: (() => void) | undefined;
  /** Textos fijos (clave `saveStatus`). */
  labels?: KapiLabelsOverride<KapiSaveStatusLabels> | undefined;
};

const ICONS = { saved: Check, error: CircleAlert, offline: CloudOff } as const;

/**
 * Indicador del guardado automático de un borrador (un cuestionario, un formulario largo): una
 * fila chica en línea con ícono y texto.
 *
 * Es una región viva amable (`role="status"`) que queda montada en todos los estados, también en
 * `idle`: un lector de pantalla sólo anuncia los cambios de una región que ya existía. Nunca toma
 * el foco, y el estado nunca se dice sólo con color.
 */
export const KapiSaveStatus = ({
  ref,
  classNames,
  className,
  status,
  savedAt,
  now,
  onRetry,
  labels,
  ...rest
}: KapiSaveStatusProps) => {
  const tx = useLabels("saveStatus", DEFAULT_SAVE_STATUS_LABELS, labels);
  const locale = useKapiFormatLocale();
  const savedDate = status === "saved" && savedAt !== undefined ? new Date(savedAt) : null;
  const dateTime = savedDate === null ? null : isoDateTime(savedDate);

  return (
    <div
      {...rest}
      ref={ref}
      {...slot(SAVE_STATUS_SLOTS, "root", classNames, `kapi-save-status--${status}`, className)}
      role="status"
      aria-live="polite"
    >
      {status === "saving" && (
        <span
          {...slot(SAVE_STATUS_SLOTS, "icon", classNames, "kapi-spinner kapi-spinner--xs")}
          aria-hidden="true"
        />
      )}
      {status !== "idle" && status !== "saving" && <StatusIcon status={status} classNames={classNames} />}
      {status !== "idle" && (
        <span {...slot(SAVE_STATUS_SLOTS, "text", classNames)}>
          {tx[status]}
          {savedDate !== null && dateTime !== null && (
            <>
              {" "}
              <time {...slot(SAVE_STATUS_SLOTS, "time", classNames)} dateTime={dateTime}>
                {formatRelativeTime(savedDate, now ?? new Date(), locale)}
              </time>
            </>
          )}
        </span>
      )}
      {status === "error" && onRetry !== undefined && (
        <KapiButton
          {...slot(SAVE_STATUS_SLOTS, "retry", classNames)}
          variant="link"
          tone="danger"
          size="xs"
          onClick={() => onRetry()}
        >
          {tx.retry}
        </KapiButton>
      )}
    </div>
  );
};

const StatusIcon = ({
  status,
  classNames
}: {
  status: keyof typeof ICONS;
  classNames: KapiSaveStatusClassNames | undefined;
}) => {
  const Icon = ICONS[status];
  return (
    <Icon {...slot(SAVE_STATUS_SLOTS, "icon", classNames)} size={14} strokeWidth={2.4} aria-hidden="true" />
  );
};
