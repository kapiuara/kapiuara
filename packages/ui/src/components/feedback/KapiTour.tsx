import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { KapiCloseReason } from "../closeReason";
import { createPortal } from "react-dom";
import "./KapiTour.css";
import { useKapiRoot } from "../../hooks/kapiRoot";
import {
  filterAvailableSteps,
  highlightBox,
  markTourSeen,
  TOUR_PLACEMENT,
  TOUR_POP_HEIGHT,
  TOUR_POP_WIDTH,
  type Box,
  type TourStep
} from "./tourLogic";
import { usePlacement } from "../../hooks/usePlacement";
import { onViewportChange } from "../../hooks/rafThrottle";
import { trapTabKey } from "../../hooks/focusLogic";
import type { KapiRootProps } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { TOUR_SLOTS } from "./tourSlots";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useDismiss } from "../../hooks/useDismiss";
import { activeHTMLElementOf, rootNodeOf, winOf } from "../../hooks/ownerDocument";
import { usePortalRootOverride } from "../../hooks/portalRoot";

/** Partes de `KapiTour` que acepta `classNames` (`root`, `highlight`, `pop`, `close`, `title`, `description`, `foot`, `progress`, `footActions`). */
export type KapiTourClassNames = KapiClassNames<"tour">;

export type KapiTourLabels = { next: string; back: string; done: string; close: string; of: string };

const DEFAULT_LABELS: KapiTourLabels = {
  next: "Siguiente",
  back: "Atrás",
  done: "Listo",
  close: "Cerrar",
  of: "de"
};

/** `className`/`style`/`id` van al popover del paso (el diálogo); la posición calculada gana sobre `style`. */
export type KapiTourProps = KapiRootProps<HTMLDivElement> & {
  /** Clases por parte (`root` es la capa del tour; `className` va a `pop`, el popover del paso). Se suman a las propias. */
  classNames?: KapiTourClassNames | undefined;
  /** Pasos del tour (se saltean los cuyo selector no existe). */
  steps: readonly TourStep[];
  /** Controlado: el tour se muestra mientras sea true. */
  open: boolean;
  /** Se llama al cerrar (X, Escape o "Listo") y cuando no hay pasos disponibles. */
  onClose: (reason: KapiCloseReason) => void;
  /**
   * Si se pasa, al cerrar se marca como visto en localStorage con esta clave (`true` = `kapi:tour-seen`).
   * Para aislar dos apps del mismo origen usa una clave con namespace, p. ej. `"tramites:tour-seen"`
   * (las claves `*:tour-seen` heredan el `v2_tour_seen` viejo en la primera lectura).
   */
  markSeen?: boolean | string | undefined;
  /** Textos fijos (clave `tour`). */
  labels?: KapiLabelsOverride<KapiTourLabels> | undefined;
};

/**
 * Tour guiado genérico: spotlight + popover, recalcula en resize/scroll, Escape cierra.
 * Accesible: el popover es un diálogo modal que recibe el foco en cada paso, atrapa Tab, y al cerrar
 * el foco vuelve a donde estaba antes de abrir.
 */
export const KapiTour = ({
  steps,
  open,
  onClose,
  markSeen,
  labels,
  classNames,
  className,
  style,
  id,
  ref
}: KapiTourProps) => {
  const l = useLabels("tour", DEFAULT_LABELS, labels);
  // Con `KapiPortalRootProvider` (iframe, shadow root), esa raíz; los selectores de los pasos se buscan en su árbol.
  const override = usePortalRootOverride();
  const resolvedRoot = useKapiRoot();
  const root = override ?? resolvedRoot;
  const query = (sel: string) => (rootNodeOf(root) ?? document).querySelector(sel);
  const [active, setActive] = useState<TourStep[]>([]);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const popRefs = useMergedRefs(popRef, ref);
  const descId = useId();

  const close = useCallback(
    (reason: KapiCloseReason) => {
      if (markSeen) markTourSeen(typeof markSeen === "string" ? markSeen : undefined);
      onClose(reason);
    },
    [markSeen, onClose]
  );

  // Firma estable: un `steps` inline cambia de referencia en cada render del padre.
  const stepsSig = steps.map((s) => s.element).join("|");
  const stepsRef = useRef(steps);
  stepsRef.current = steps;

  // Al abrir (o si los pasos realmente cambian): filtrar pasos por existencia.
  useEffect(() => {
    if (!open) {
      setActive([]);
      return;
    }
    const ss = filterAvailableSteps(stepsRef.current, (sel) => query(sel) !== null);
    if (!ss.length) {
      // No lo cerró el usuario: ninguno de los pasos encontró su elemento. Decirle `escape` al
      // consumidor sería inventar una tecla que nadie apretó, y es justo la razón que él usa para
      // decidir si un cierre fue accidental.
      close("unavailable");
      return;
    }
    setActive(ss);
    setI(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, stepsSig]);

  const step = open ? active[i] : undefined;

  // Recordar el foco previo al abrir y devolverlo al cerrar (o desmontar).
  useLayoutEffect(() => {
    if (!open) return undefined;
    const prev = activeHTMLElementOf(override);
    return () => {
      if (prev?.isConnected) prev.focus();
    };
  }, [open, override]);

  // Cada paso nuevo enfoca el diálogo: el lector anuncia su título y descripción.
  useEffect(() => {
    if (step && root) popRef.current?.focus();
  }, [step, root]);

  // Medir el elemento del paso (spotlight) y seguirlo en resize/scroll.
  useLayoutEffect(() => {
    if (!step) return undefined;
    const el = query(step.element);
    if (!el) {
      setBox(null);
      return undefined;
    }
    el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    const upd = () => setBox(highlightBox(el.getBoundingClientRect()));
    upd();
    const view = winOf(el);
    return onViewportChange(upd, view ? { target: view } : {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Popover con el motor único: tamaño estimado (300×180), debajo del elemento y arriba si no entra;
  // sin elemento, en la esquina. Visible desde el primer render: recibe el foco en cada paso.
  const { style: popStyle, update: updatePop } = usePlacement({
    open: !!step && !!root,
    anchor: () => {
      const el = step ? query(step.element) : null;
      return el ? el.getBoundingClientRect() : null;
    },
    floatingRef: popRef,
    measure: false,
    estimate: { width: TOUR_POP_WIDTH, height: TOUR_POP_HEIGHT },
    ...TOUR_PLACEMENT,
    width: { max: TOUR_POP_WIDTH },
    hideUntilPlaced: false
  });
  // Paso nuevo (después del scrollIntoView de arriba): reubicar.
  useLayoutEffect(() => {
    if (step) updatePop();
  }, [step, updatePop]);

  // Escape cierra (con el foco fuera del popover; dentro lo consume onKeyDown).
  useDismiss(!!step, { zones: [popRef], outside: false, onDismiss: (reason) => close(reason) });

  if (!root || !step) return null;

  const last = i === active.length - 1;

  return createPortal(
    <div {...slot(TOUR_SLOTS, "root", classNames)}>
      {box && <div {...slot(TOUR_SLOTS, "highlight", classNames)} style={box} />}
      <div
        ref={popRefs}
        id={id}
        {...slot(TOUR_SLOTS, "pop", classNames, className)}
        style={{ ...style, ...popStyle }}
        role="dialog"
        aria-modal="true"
        aria-label={step.title}
        aria-describedby={descId}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            // Se consume acá para que el <dialog> de un KapiModal contenedor no cierre también.
            e.preventDefault();
            e.stopPropagation();
            close("escape");
            return;
          }
          trapTabKey(e, popRef.current);
        }}
      >
        <button
          type="button"
          {...slot(TOUR_SLOTS, "close", classNames)}
          onClick={() => close("close-button")}
          aria-label={l.close}
        >
          ×
        </button>
        <div {...slot(TOUR_SLOTS, "title", classNames)}>{step.title}</div>
        <div {...slot(TOUR_SLOTS, "description", classNames)} id={descId}>
          {step.description}
        </div>
        <div {...slot(TOUR_SLOTS, "foot", classNames)}>
          <span {...slot(TOUR_SLOTS, "progress", classNames)}>
            {i + 1} {l.of} {active.length}
          </span>
          <div {...slot(TOUR_SLOTS, "footActions", classNames)}>
            {i > 0 && (
              <button type="button" className="kapi-btn" onClick={() => setI(i - 1)}>
                {l.back}
              </button>
            )}
            <button
              type="button"
              className="kapi-btn kapi-btn--primary"
              onClick={() => (last ? close("item-selected") : setI(i + 1))}
            >
              {last ? l.done : l.next}
            </button>
          </div>
        </div>
      </div>
    </div>,
    root
  );
};

/** Estado mínimo para controlar un tour: `const t = useKapiTour(); <KapiTour open={t.open} onClose={t.close} .../>`. */
export const useKapiTour = (initialOpen = false) => {
  const [open, setOpen] = useState(initialOpen);
  return { open, start: useCallback(() => setOpen(true), []), close: useCallback(() => setOpen(false), []) };
};
