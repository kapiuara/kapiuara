import { useSyncExternalStore, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";
import "./feedback.css";
import { useSuaveRoot } from "../../hooks/suaveRoot";
import { toastStore, type CapyToastVariant } from "./toastStore";
import { joinClasses, type CapyRootProps } from "../rootProps";
import { useLabels } from "../locale/CapyLocaleProvider";
import type { CapyLabelsOverride } from "../labelsLogic";

export type CapyToastLabels = { close: string };

export const DEFAULT_TOAST_LABELS: CapyToastLabels = { close: "Cerrar" };

type ToastConf = { Icon: ComponentType<LucideProps>; color: string };

const CONF: Record<CapyToastVariant, ToastConf> = {
  success: { Icon: CheckCircle2, color: "var(--capy-success)" },
  error: { Icon: XCircle, color: "var(--capy-danger)" },
  info: { Icon: Info, color: "var(--capy-info)" },
  warning: { Icon: AlertTriangle, color: "var(--capy-warning)" }
};

/** `className`/`style`/`id` van a la pila de toasts (portaleada a `.capy-suave`). */
export type CapyToastContainerProps = CapyRootProps & {
  /** Etiqueta accesible del botón de cierre. Gana sobre `labels.close` ("Cerrar"). */
  closeLabel?: string;
  /** Textos fijos (clave `toast`). */
  labels?: CapyLabelsOverride<CapyToastLabels> | undefined;
};

/** Montalo una vez en la app: apila los toasts (nunca se encilman) en `.capy-suave`. */
export const CapyToastContainer = ({
  closeLabel: closeLabelProp,
  labels,
  className,
  style,
  id
}: CapyToastContainerProps) => {
  const tx = useLabels("toast", DEFAULT_TOAST_LABELS, labels);
  const closeLabel = closeLabelProp ?? tx.close;
  const list = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot, toastStore.getSnapshot);
  const root = useSuaveRoot();
  if (!root) return null;

  return createPortal(
    <div id={id} className={joinClasses("capy-toasts", className)} style={style} aria-live="polite">
      {list.map((t) => {
        const { Icon, color } = CONF[t.variant];
        return (
          <div
            key={t.id}
            className={`capy-toast ${t.leaving ? "capy-toast--out" : "capy-toast--in"}`}
            // La salida termina cuando termina su animación (duración = token), no por un número fijo.
            onAnimationEnd={(e) => {
              if (t.leaving && e.animationName === "capy-toast-out") toastStore.remove(t.id);
            }}
          >
            <span className={`capy-toast__icon capy-toast__icon--${t.variant}`}>
              <Icon size={18} strokeWidth={2.2} color={color} />
            </span>
            <span className="capy-toast__msg">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="capy-toast__action"
                onClick={() => {
                  // Se cierra aunque la acción lance (el error sigue su curso).
                  try {
                    t.action?.onClick();
                  } finally {
                    toastStore.dismiss(t.id);
                  }
                }}
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              className="capy-toast__x"
              aria-label={closeLabel}
              onClick={() => toastStore.dismiss(t.id)}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>,
    root
  );
};
