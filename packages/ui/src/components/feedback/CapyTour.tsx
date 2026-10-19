import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./feedback.css";
import { useSuaveRoot } from "../../hooks/suaveRoot";
import {
  filterAvailableSteps,
  highlightBox,
  markTourSeen,
  popoverPosition,
  type Box,
  type TourStep
} from "./tourLogic";
import { onViewportChange } from "../../hooks/rafThrottle";

export type CapyTourLabels = { next: string; back: string; done: string; close: string; of: string };

const DEFAULT_LABELS: CapyTourLabels = {
  next: "Siguiente",
  back: "Atrás",
  done: "Listo",
  close: "Cerrar",
  of: "de"
};

export type CapyTourProps = {
  /** Pasos del tour (se saltean los cuyo selector no existe). */
  steps: readonly TourStep[];
  /** Controlado: el tour se muestra mientras sea true. */
  open: boolean;
  /** Se llama al cerrar (X, Escape o "Listo") y cuando no hay pasos disponibles. */
  onClose: () => void;
  /**
   * Si se pasa, al cerrar se marca como visto en localStorage con esta clave (`true` = `capy:tour-seen`).
   * Para aislar dos apps del mismo origen usá una clave con namespace, p. ej. `"tramites:tour-seen"`
   * (las claves `*:tour-seen` heredan el `v2_tour_seen` viejo en la primera lectura).
   */
  markSeen?: boolean | string;
  labels?: Partial<CapyTourLabels>;
};

/** Tour guiado genérico: spotlight + popover, recalcula en resize/scroll, Escape cierra. */
export const CapyTour = ({ steps, open, onClose, markSeen, labels }: CapyTourProps) => {
  const l = { ...DEFAULT_LABELS, ...labels };
  const root = useSuaveRoot();
  const [active, setActive] = useState<TourStep[]>([]);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);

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

  // Medir el elemento del paso y seguirlo en resize/scroll.
  useLayoutEffect(() => {
    if (!step) return undefined;
    const el = document.querySelector(step.element);
    if (!el) {
      setBox(null);
      setAnchor(null);
      return undefined;
    }
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
    const upd = () => {
      const r = el.getBoundingClientRect();
      setAnchor(r);
      setBox(highlightBox(r));
    };
    upd();
    return onViewportChange(upd);
  }, [step]);

  // Escape cierra.
  useEffect(() => {
    if (!step) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [step, close]);

  if (!root || !step) return null;

  const last = i === active.length - 1;
  const pop = popoverPosition(anchor, { width: window.innerWidth, height: window.innerHeight });

  return createPortal(
    <div className="capy-tour">
      {box && <div className="capy-tour__hl" style={box} />}
      <div className="capy-tour__pop" style={pop} role="dialog" aria-label={step.title}>
        <button type="button" className="capy-tour__x" onClick={close} aria-label={l.close}>
          ×
        </button>
        <div className="capy-tour__title">{step.title}</div>
        <div className="capy-tour__desc">{step.description}</div>
        <div className="capy-tour__foot">
          <span className="capy-tour__prog">
            {i + 1} {l.of} {active.length}
          </span>
          <div className="capy-tour__foot-actions">
            {i > 0 && (
              <button type="button" className="capy-btn" onClick={() => setI(i - 1)}>
                {l.back}
              </button>
            )}
            <button
              type="button"
              className="capy-btn capy-btn--primary"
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

/** Estado mínimo para controlar un tour: `const t = useCapyTour(); <CapyTour open={t.open} onClose={t.close} .../>`. */
export const useCapyTour = (initialOpen = false) => {
  const [open, setOpen] = useState(initialOpen);
  return { open, start: useCallback(() => setOpen(true), []), close: useCallback(() => setOpen(false), []) };
};
