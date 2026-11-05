import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType
} from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, XCircle, type LucideProps } from "lucide-react";
import "./feedback.css";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { getPortalRoot } from "../overlays/useNativeDialog";
import { docOf } from "../../hooks/ownerDocument";
import { usePortalRootOverride } from "../../hooks/portalRoot";
import { modalStack } from "../overlays/modalStack";
import { moveNode, raisePopover } from "./toastLayer";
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

/** `className`/`style`/`id` van a la pila de toasts (portaleada a `.kapi`, o al modal abierto de arriba). */
export type KapiToastContainerProps = KapiRootProps<HTMLDivElement> & {
  /** Etiqueta accesible del botón de cierre. Gana sobre `labels.close` ("Cerrar"). */
  closeLabel?: string;
  /** Textos fijos (clave `toast`). */
  labels?: KapiLabelsOverride<KapiToastLabels> | undefined;
};

const supportsPopover = () =>
  typeof HTMLElement !== "undefined" && typeof HTMLElement.prototype.showPopover === "function";

/**
 * Montalo una vez en la app: apila los toasts (nunca se enciman) en `.kapi`. La pila es un
 * `popover="manual"` en la top layer; con un modal nativo abierto se muda adentro del de arriba
 * (fuera de él todo es `inert`) y se vuelve a subir, así un "Guardado ✓" desde un modal se ve y su
 * acción se puede clickear. Es siempre el mismo nodo (la live region no se re-monta).
 */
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
  const regionRef = useRef<HTMLDivElement>(null);
  const regionRefs = useMergedRefs(regionRef, ref);

  // Un host estable (`display: contents`) que se muda entre la raíz `.kapi` y el modal de arriba;
  // React portalea siempre al mismo nodo, así la región no se re-monta al mudarse.
  // Con `KapiPortalRootProvider` (iframe, shadow root), el host vive en el documento de esa raíz.
  const override = usePortalRootOverride();
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const doc = docOf(override);
    if (!doc) return undefined;
    const el = doc.createElement("div");
    el.className = "kapi-toasts-host";
    el.style.display = "contents";
    const sync = () => {
      const target = modalStack.topOf(doc) ?? override ?? getPortalRoot();
      if (!target) return;
      moveNode(el, target);
      if (regionRef.current) raisePopover(regionRef.current);
    };
    sync();
    setHost(el);
    const unsubscribe = modalStack.subscribe(sync);
    return () => {
      unsubscribe();
      el.remove();
    };
  }, [override]);

  // Al montar la región y con cada toast nuevo: arriba de lo que se haya abierto en la top layer.
  const newestId = list.length ? Math.max(...list.map((t) => t.id)) : 0;
  useLayoutEffect(() => {
    if (regionRef.current) raisePopover(regionRef.current);
  }, [host, newestId]);

  if (!host) return null;

  return createPortal(
    <div
      ref={regionRefs}
      id={id}
      className={joinClasses("kapi-toasts", className)}
      style={style}
      aria-live="polite"
      // Solo con soporte: sin la API, el atributo no aporta nada (y un UA que lo estiliza la ocultaría).
      popover={supportsPopover() ? "manual" : undefined}
    >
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
    host
  );
};
