import { useSyncExternalStore, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";
import "./feedback.css";
import { useSuaveRoot } from "../../hooks/suaveRoot";
import { toastStore, type ToastVariant } from "./toastStore";

type ToastConf = { Icon: ComponentType<LucideProps>; color: string };

const CONF: Record<ToastVariant, ToastConf> = {
  success: { Icon: CheckCircle2, color: "var(--capy-success)" },
  error: { Icon: XCircle, color: "var(--capy-danger)" },
  info: { Icon: Info, color: "var(--capy-info)" },
  warning: { Icon: AlertTriangle, color: "var(--capy-warning)" }
};

export type CapyToastContainerProps = {
  /** Etiqueta accesible del botón de cierre. */
  closeLabel?: string;
};

/** Montalo una vez en la app: apila los toasts (nunca se encilman) en `.capy-suave`. */
export const CapyToastContainer = ({ closeLabel = "Cerrar" }: CapyToastContainerProps) => {
  const list = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot, toastStore.getSnapshot);
  const root = useSuaveRoot();
  if (!root) return null;

  return createPortal(
    <div className="capy-toasts" aria-live="polite">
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
