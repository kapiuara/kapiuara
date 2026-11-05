import { useSyncExternalStore, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";
import "./feedback.css";
import { useKapiRoot } from "../../hooks/kapiRoot";
import { toastStore, type KapiToastTone } from "./toastStore";
import { joinClasses, type KapiRootProps } from "../rootProps";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";

export type KapiToastLabels = { close: string };

export const DEFAULT_TOAST_LABELS: KapiToastLabels = { close: "Cerrar" };

type ToastConf = { Icon: ComponentType<LucideProps>; color: string };

const CONF: Record<KapiToastTone, ToastConf> = {
  success: { Icon: CheckCircle2, color: "var(--kapi-success)" },
  danger: { Icon: XCircle, color: "var(--kapi-danger)" },
  info: { Icon: Info, color: "var(--kapi-info)" },
  warning: { Icon: AlertTriangle, color: "var(--kapi-warning)" }
};

/** `className`/`style`/`id` van a la pila de toasts (portaleada a `.kapi`). */
export type KapiToastContainerProps = KapiRootProps<HTMLDivElement> & {
  /** Etiqueta accesible del botón de cierre. Gana sobre `labels.close` ("Cerrar"). */
  closeLabel?: string;
  /** Textos fijos (clave `toast`). */
  labels?: KapiLabelsOverride<KapiToastLabels> | undefined;
};

/** Montalo una vez en la app: apila los toasts (nunca se encilman) en `.kapi`. */
export const KapiToastContainer = ({
  closeLabel: closeLabelProp,
  labels,
  className,
  style,
  id,
  ref
}: KapiToastContainerProps) => {
  const tx = useLabels("toast", DEFAULT_TOAST_LABELS, labels);
  const closeLabel = closeLabelProp ?? tx.close;
  const list = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot, toastStore.getSnapshot);
  const root = useKapiRoot();
  if (!root) return null;

  return createPortal(
    <div ref={ref} id={id} className={joinClasses("kapi-toasts", className)} style={style} aria-live="polite">
      {list.map((t) => {
        const { Icon, color } = CONF[t.tone];
        return (
          <div
            key={t.id}
            className={`kapi-toast ${t.leaving ? "kapi-toast--out" : "kapi-toast--in"}`}
            // La salida termina cuando termina su animación (duración = token), no por un número fijo.
            onAnimationEnd={(e) => {
              if (t.leaving && e.animationName === "kapi-toast-out") toastStore.remove(t.id);
            }}
          >
            <span className={`kapi-toast__icon kapi-toast__icon--${t.tone}`}>
              <Icon size={18} strokeWidth={2.2} color={color} />
            </span>
            <span className="kapi-toast__msg">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="kapi-toast__action"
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
              className="kapi-toast__x"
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
