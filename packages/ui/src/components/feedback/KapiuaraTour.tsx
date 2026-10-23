import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./feedback.css";
import { useKapiuaraRoot } from "../../hooks/kapiuaraRoot";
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
import { joinClasses, type KapiuaraRootProps } from "../rootProps";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type KapiuaraTourLabels = { next: string; back: string; done: string; close: string; of: string };

const DEFAULT_LABELS: KapiuaraTourLabels = {
  next: "Siguiente",
  back: "Atrás",
  done: "Listo",
  close: "Cerrar",
  of: "de"
};

/** `className`/`style`/`id` van al popover del paso (el diálogo); la posición calculada gana sobre `style`. */
export type KapiuaraTourProps = KapiuaraRootProps & {
  /** Pasos del tour (se saltean los cuyo selector no existe). */
  steps: readonly TourStep[];
  /** Controlado: el tour se muestra mientras sea true. */
  open: boolean;
  /** Se llama al cerrar (X, Escape o "Listo") y cuando no hay pasos disponibles. */
  onClose: () => void;
  /**
   * Si se pasa, al cerrar se marca como visto en localStorage con esta clave (`true` = `kapiuara:tour-seen`).
   * Para aislar dos apps del mismo origen usa una clave con namespace, p. ej. `"tramites:tour-seen"`
   * (las claves `*:tour-seen` heredan el `v2_tour_seen` viejo en la primera lectura).
   */
  markSeen?: boolean | string;
  /** Textos fijos (clave `tour`). */
  labels?: KapiuaraLabelsOverride<KapiuaraTourLabels> | undefined;
};

/**
 * Tour guiado genérico: spotlight + popover, recalcula en resize/scroll, Escape cierra.
 * Accesible: el popover es un diálogo modal que recibe el foco en cada paso, atrapa Tab, y al cerrar
 * el foco vuelve a donde estaba antes de abrir.
 */
export const KapiuaraTour = ({
  steps,
  open,
  onClose,
  markSeen,
  labels,
  className,
  style,
  id
}: KapiuaraTourProps) => {
  const l = useLabels("tour", DEFAULT_LABELS, labels);
  const root = useKapiuaraRoot();
  const [active, setActive] = useState<TourStep[]>([]);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const descId = useId();

  const close = useCallback(() => {
    if (markSeen) markTourSeen(typeof markSeen === "string" ? markSeen : undefined);
    onClose();
  }, [markSeen, onClose]);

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
    const ss = filterAvailableSteps(stepsRef.current, (sel) => document.querySelector(sel) !== null);
    if (!ss.length) {
      close();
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
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      if (prev?.isConnected) prev.focus();
    };
  }, [open]);

  // Cada paso nuevo enfoca el diálogo: el lector anuncia su título y descripción.
  useEffect(() => {
    if (step && root) popRef.current?.focus();
  }, [step, root]);

  // Medir el elemento del paso (spotlight) y seguirlo en resize/scroll.
  useLayoutEffect(() => {
    if (!step) return undefined;
    const el = document.querySelector(step.element);
    if (!el) {
      setBox(null);
      return undefined;
    }
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
    const upd = () => setBox(highlightBox(el.getBoundingClientRect()));
    upd();
    return onViewportChange(upd);
  }, [step]);

  // Popover con el motor único: tamaño estimado (300×180), debajo del elemento y arriba si no entra;
  // sin elemento, en la esquina. Visible desde el primer render: recibe el foco en cada paso.
  const { style: popStyle, update: updatePop } = usePlacement({
    open: !!step && !!root,
    anchor: () => {
      const el = step ? document.querySelector(step.element) : null;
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

  // Escape cierra.
  useEffect(() => {
    if (!step) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Sin preventDefault, el <dialog> de un KapiuaraModal contenedor también cancelaría (cierra los dos).
        // Este listener de `document` cubre el Escape con el foco fuera del popover (dentro lo consume onKeyDown).
        e.preventDefault();
        close();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [step, close]);

  if (!root || !step) return null;

  const last = i === active.length - 1;

  return createPortal(
    <div className="kapiuara-tour">
      {box && <div className="kapiuara-tour__hl" style={box} />}
      <div
        ref={popRef}
        id={id}
        className={joinClasses("kapiuara-tour__pop", className)}
        style={{ ...style, ...popStyle }}
        role="dialog"
        aria-modal="true"
        aria-label={step.title}
        aria-describedby={descId}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            // Se consume acá para que el <dialog> de un KapiuaraModal contenedor no cierre también.
            e.preventDefault();
            e.stopPropagation();
            close();
            return;
          }
          trapTabKey(e, popRef.current);
        }}
      >
        <button type="button" className="kapiuara-tour__x" onClick={close} aria-label={l.close}>
          ×
        </button>
        <div className="kapiuara-tour__title">{step.title}</div>
        <div className="kapiuara-tour__desc" id={descId}>
          {step.description}
        </div>
        <div className="kapiuara-tour__foot">
          <span className="kapiuara-tour__prog">
            {i + 1} {l.of} {active.length}
          </span>
          <div className="kapiuara-tour__foot-actions">
            {i > 0 && (
              <button type="button" className="kapiuara-btn" onClick={() => setI(i - 1)}>
                {l.back}
              </button>
            )}
            <button
              type="button"
              className="kapiuara-btn kapiuara-btn--primary"
              onClick={() => (last ? close() : setI(i + 1))}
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

/** Estado mínimo para controlar un tour: `const t = useKapiuaraTour(); <KapiuaraTour open={t.open} onClose={t.close} .../>`. */
export const useKapiuaraTour = (initialOpen = false) => {
  const [open, setOpen] = useState(initialOpen);
  return { open, start: useCallback(() => setOpen(true), []), close: useCallback(() => setOpen(false), []) };
};
