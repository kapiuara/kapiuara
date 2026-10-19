import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode
} from "react";
import { createPortal } from "react-dom";
import { resolveSuaveRoot } from "../../hooks/suaveRoot";
import { CapyTooltip } from "../overlays/CapyTooltip";
import {
  annotationClasses,
  annotationRole,
  type AnnotationTone,
  type AnnotationUnderline
} from "./annotationLogic";
import { placePopover } from "../overlays/popoverLogic";
import "./CapyAnnotation.css";

export type CapyAnnotationProps = {
  /** El término resaltado (inline). */
  children: ReactNode;
  /** Texto corto que se muestra al pasar el mouse / enfocar. */
  info: ReactNode;
  /** Variante visual del subrayado. Default "dotted". */
  underline?: AnnotationUnderline;
  /** Tono del resaltado (reusa tokens --capy-*). Default "primary". */
  tone?: AnnotationTone;
  /** Si se pasa, el término es clickeable (cursor pointer + onClick); útil para "ver más". */
  onClick?: () => void;
  /** Contenido rico opcional para un popover (título + cuerpo) en vez del tooltip simple. */
  popover?: { title?: ReactNode; body: ReactNode };
  /**
   * Popover interactivo: el contenido se puede seleccionar/copiar y el mouse puede pasar del término al popover.
   * Cierra con click afuera, Escape o al salir de ambos. Default false (hint efímero, sin eventos de mouse).
   */
  interactive?: boolean;
  className?: string;
  /** Etiqueta accesible si `info`/children no alcanzan. */
  ariaLabel?: string;
};

const POP_GAP = 8;
const POP_MARGIN = 8;
/** Grace period (ms) to travel from the term to the popover before it closes. */
const LEAVE_DELAY = 150;

type PopPos = { top: number; left: number; side: "top" | "bottom" };

/** Término anotado: texto resaltado que revela info al hover/foco y, opcionalmente, es clickeable. */
export function CapyAnnotation({
  children,
  info,
  underline = "dotted",
  tone = "primary",
  onClick,
  popover,
  interactive = false,
  className,
  ariaLabel
}: CapyAnnotationProps) {
  const id = useId();
  const termRef = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const popRef = useRef<HTMLSpanElement>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pos, setPos] = useState<PopPos | null>(null);

  const { element, tabIndex, mode } = annotationRole(onClick, popover, info);
  const classes = annotationClasses({ underline, tone, clickable: !!onClick, className });

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      setDismissed(true);
    }
  };
  const clearTimer = () => clearTimeout(leaveTimer.current);
  const show = () => {
    clearTimer();
    setDismissed(false);
    setOpen(true);
  };
  const hide = () => {
    clearTimer();
    setOpen(false);
    setDismissed(false);
  };
  /** Interactive mode waits a grace period so the pointer can cross the gap into the popover. */
  const hideSoon = () => {
    if (!interactive) return hide();
    clearTimer();
    leaveTimer.current = setTimeout(hide, LEAVE_DELAY);
  };
  const onBlur = (e: { relatedTarget: EventTarget | null }) => {
    const next = e.relatedTarget as Node | null;
    if (interactive && next && popRef.current?.contains(next)) return;
    hide();
  };

  // Viewport coordinates measured from the term; flips above when it does not fit below.
  const measure = useCallback(() => {
    const term = termRef.current;
    if (!term) return;
    const r = term.getBoundingClientRect();
    const h = popRef.current?.offsetHeight ?? 0;
    const w = popRef.current?.offsetWidth ?? 0;
    const place = placePopover(
      r,
      { width: w, height: h },
      { width: window.innerWidth, height: window.innerHeight },
      { side: "bottom", align: "center", offset: POP_GAP, margin: POP_MARGIN }
    );
    // The popover CSS centers with translateX(-50%): left is its center, not its edge.
    setPos({ left: place.left + w / 2, top: place.top, side: place.side === "top" ? "top" : "bottom" });
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    measure();
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [open, measure]);

  // Interactive: close on outside press or Escape anywhere (focus may be inside the popover).
  useEffect(() => {
    if (!open || !interactive) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!termRef.current?.contains(t) && !popRef.current?.contains(t)) hide();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setDismissed(true);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, interactive]);

  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  const common = {
    className: classes,
    onKeyDown,
    onClick,
    "aria-label": ariaLabel,
    "data-dismissed": dismissed ? "" : undefined
  };

  if (mode === "tooltip") {
    const label = String(info);
    const term =
      element === "button" ? (
        <button {...common} type="button" onBlur={hide}>
          {children}
        </button>
      ) : (
        <span {...common} tabIndex={tabIndex} onBlur={hide}>
          {children}
        </span>
      );
    return (
      <CapyTooltip label={label} prefer="top">
        {term}
      </CapyTooltip>
    );
  }

  const body = popover ?? { body: info };
  const popProps = {
    ...common,
    ref: termRef as never,
    "aria-describedby": open ? id : undefined,
    onFocus: show,
    onBlur
  };
  const root = open ? resolveSuaveRoot(termRef.current) : null;

  return (
    <span className="capy-annotation-wrap" onMouseEnter={show} onMouseLeave={hideSoon}>
      {element === "button" ? (
        <button {...popProps} type="button">
          {children}
        </button>
      ) : (
        <span {...popProps} tabIndex={tabIndex}>
          {children}
        </span>
      )}
      {root &&
        createPortal(
          <span
            ref={popRef}
            id={id}
            role="tooltip"
            className="capy-annotation__pop"
            data-side={pos?.side ?? "bottom"}
            data-interactive={interactive ? "" : undefined}
            style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? undefined : "hidden" }}
            tabIndex={interactive ? -1 : undefined}
            onMouseEnter={interactive ? clearTimer : undefined}
            onMouseLeave={interactive ? hideSoon : undefined}
            onBlur={interactive ? onBlur : undefined}
          >
            {body.title && <span className="capy-annotation__title">{body.title}</span>}
            <span className="capy-annotation__body">{body.body}</span>
          </span>,
          root
        )}
    </span>
  );
}

export default CapyAnnotation;
