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
import "./KapiToastContainer.css";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { getPortalRoot } from "../overlays/useNativeDialog";
import { activeElementOf, docOf } from "../../hooks/ownerDocument";
import { usePortalRootOverride } from "../../hooks/portalRoot";
import { modalStack } from "../overlays/modalStack";
import { moveNode, raisePopover } from "./toastLayer";
import { toastStore, type KapiToastItem, type KapiToastTone } from "./toastStore";
import type { KapiRootProps } from "../rootProps";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { TOAST_SLOTS } from "./toastSlots";

/** Partes de `KapiToastContainer` que acepta `classNames` (`root`, `urgent`, `item`, `icon`, `message`, `description`, `action`, `close`). */
export type KapiToastClassNames = KapiClassNames<"toast">;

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
  /** Clases por parte (`root` es la pila, `item` cada aviso). Se suman a las propias. */
  classNames?: KapiToastClassNames | undefined;
  /** Etiqueta accesible del botón de cierre. Gana sobre `labels.close` ("Cerrar"). */
  closeLabel?: string | undefined;
  /** Textos fijos (clave `toast`). */
  labels?: KapiLabelsOverride<KapiToastLabels> | undefined;
};

const setPaused = (paused: boolean) => (paused ? toastStore.pause() : toastStore.resume());

const supportsPopover = () =>
  typeof HTMLElement !== "undefined" && typeof HTMLElement.prototype.showPopover === "function";

/**
 * Montalo una vez en la app: apila los toasts (nunca se enciman) en `.kapi`. La pila es un
 * `popover="manual"` en la top layer; con un modal nativo abierto se muda adentro del de arriba
 * (fuera de él todo es `inert`) y se vuelve a subir, así un "Guardado ✓" desde un modal se ve y su
 * acción se puede clickear. Es siempre el mismo nodo (la live region no se re-monta).
 *
 * La pila es `aria-live="polite"`; los `danger` van arriba, en un grupo `aria-live="assertive"` que
 * existe desde el montaje (vacío), así se anuncian con prioridad y una sola vez. Con el puntero
 * encima o el foco adentro, los timers se pausan (cada toast conserva lo que le faltaba).
 */
export const KapiToastContainer = ({
  closeLabel: closeLabelProp,
  labels,
  classNames,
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

  // Pausa mientras el puntero está encima o el foco adentro (para leer o llegar a la acción).
  const hovered = useRef(false);
  const focused = useRef(false);
  const syncPause = () => setPaused(hovered.current || focused.current);
  // Un toast que se va con el foco adentro no dispara `blur`, y uno que se va bajo el puntero no
  // dispara `pointerleave` hasta que el puntero se mueve: se corrige al cambiar la lista.
  useEffect(() => {
    const region = regionRef.current;
    if (focused.current && !(region && region.contains(activeElementOf(region)))) focused.current = false;
    if (!list.length) hovered.current = false;
    setPaused(hovered.current || focused.current);
  }, [list]);
  useEffect(() => () => toastStore.resume(), []);

  if (!host) return null;

  const renderToast = (t: KapiToastItem) => {
    const { Icon, color } = CONF[t.tone];
    return (
      <div
        key={t.id}
        {...slot(TOAST_SLOTS, "item", classNames, t.leaving ? "kapi-toast--out" : "kapi-toast--in")}
        // La salida termina cuando termina su animación (duración = token), no por un número fijo.
        onAnimationEnd={(e) => {
          if (t.leaving && e.animationName === "kapi-toast-out") toastStore.remove(t.id);
        }}
      >
        <span {...slot(TOAST_SLOTS, "icon", classNames, `kapi-toast__icon--${t.tone}`)}>
          {t.loading ? (
            // `kapi-spinner`: el gate de movimiento lo trata como loop de carga (no se congela).
            <span className="kapi-spinner kapi-spinner--sm" aria-hidden="true" />
          ) : (
            <Icon size={18} strokeWidth={2.2} color={color} />
          )}
        </span>
        <span {...slot(TOAST_SLOTS, "message", classNames)}>
          {t.description ? (
            <>
              <span>{t.message}</span>
              <span {...slot(TOAST_SLOTS, "description", classNames)}>{t.description}</span>
            </>
          ) : (
            t.message
          )}
        </span>
        {t.action && (
          <button
            type="button"
            {...slot(TOAST_SLOTS, "action", classNames)}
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
          {...slot(TOAST_SLOTS, "close", classNames)}
          aria-label={closeLabel}
          onClick={() => toastStore.dismiss(t.id)}
        >
          ×
        </button>
      </div>
    );
  };

  return createPortal(
    <div
      ref={regionRefs}
      id={id}
      {...slot(TOAST_SLOTS, "root", classNames, className)}
      style={style}
      aria-live="polite"
      // Solo con soporte: sin la API, el atributo no aporta nada (y un UA que lo estiliza la ocultaría).
      popover={supportsPopover() ? "manual" : undefined}
      onPointerEnter={() => {
        hovered.current = true;
        syncPause();
      }}
      onPointerLeave={() => {
        hovered.current = false;
        syncPause();
      }}
      onFocus={() => {
        focused.current = true;
        syncPause();
      }}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        focused.current = false;
        syncPause();
      }}
    >
      {/* Estable y anidada: lo que entra acá se anuncia assertive (la región más cercana manda). */}
      <div {...slot(TOAST_SLOTS, "urgent", classNames)} aria-live="assertive">
        {list.filter((t) => t.tone === "danger").map(renderToast)}
      </div>
      {list.filter((t) => t.tone !== "danger").map(renderToast)}
    </div>,
    host
  );
};
