import { useSyncExternalStore, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";
import "./feedback.css";
import { useSuaveRoot } from "../../hooks/suaveRoot";
import { toastStore, type KapiuaraToastVariant } from "./toastStore";
import { joinClasses, type KapiuaraRootProps } from "../rootProps";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type KapiuaraToastLabels = { close: string };

export const DEFAULT_TOAST_LABELS: KapiuaraToastLabels = { close: "Cerrar" };

type ToastConf = { Icon: ComponentType<LucideProps>; color: string };

const CONF: Record<KapiuaraToastVariant, ToastConf> = {
  success: { Icon: CheckCircle2, color: "var(--kapiuara-success)" },
  error: { Icon: XCircle, color: "var(--kapiuara-danger)" },
  info: { Icon: Info, color: "var(--kapiuara-info)" },
  warning: { Icon: AlertTriangle, color: "var(--kapiuara-warning)" }
};

/** `className`/`style`/`id` van a la pila de toasts (portaleada a `.kapiuara-suave`). */
export type KapiuaraToastContainerProps = KapiuaraRootProps & {
  /** Etiqueta accesible del botón de cierre. Gana sobre `labels.close` ("Cerrar"). */
  closeLabel?: string;
  /** Textos fijos (clave `toast`). */
  labels?: KapiuaraLabelsOverride<KapiuaraToastLabels> | undefined;
};

/** Montalo una vez en la app: apila los toasts (nunca se encilman) en `.kapiuara-suave`. */
export const KapiuaraToastContainer = ({
  closeLabel: closeLabelProp,
  labels,
  className,
  style,
  id
}: KapiuaraToastContainerProps) => {
  const tx = useLabels("toast", DEFAULT_TOAST_LABELS, labels);
  const closeLabel = closeLabelProp ?? tx.close;
  const list = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot, toastStore.getSnapshot);
  const root = useSuaveRoot();
  if (!root) return null;

  return createPortal(
    <div id={id} className={joinClasses("kapiuara-toasts", className)} style={style} aria-live="polite">
      {list.map((t) => {
        const { Icon, color } = CONF[t.variant];
        return (
          <div
            key={t.id}
            className={`kapiuara-toast ${t.leaving ? "kapiuara-toast--out" : "kapiuara-toast--in"}`}
            // La salida termina cuando termina su animación (duración = token), no por un número fijo.
            onAnimationEnd={(e) => {
              if (t.leaving && e.animationName === "kapiuara-toast-out") toastStore.remove(t.id);
            }}
          >
            <span className={`kapiuara-toast__icon kapiuara-toast__icon--${t.variant}`}>
              <Icon size={18} strokeWidth={2.2} color={color} />
            </span>
            <span className="kapiuara-toast__msg">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="kapiuara-toast__action"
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
              className="kapiuara-toast__x"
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
