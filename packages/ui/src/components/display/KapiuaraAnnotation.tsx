import {
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode
} from "react";
import { createPortal } from "react-dom";
import { resolveKapiuaraRoot } from "../../hooks/kapiuaraRoot";
import { KapiuaraTooltip } from "../overlays/KapiuaraTooltip";
import {
  annotationClasses,
  annotationRole,
  type KapiuaraAnnotationTone,
  type KapiuaraAnnotationUnderline
} from "./annotationLogic";
import "./KapiuaraAnnotation.css";
import { usePlacement } from "../../hooks/usePlacement";
import { joinIds } from "../inputs/fieldLogic";

/**
 * Atributos nativos (`id`, `style`, `data-*`, handlers de mouse…) van al término resaltado (el `<span>`/`<button>`
 * que lleva `className`); el foco, el teclado, `onClick` y el nombre (`aria-label`) van al término. Un `aria-describedby`
 * propio se suma al del popover.
 */
export type KapiuaraAnnotationProps = Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "onClick" | "onKeyDown" | "onFocus" | "onBlur" | "tabIndex" | "popover"
> & {
  /** El término resaltado (inline). */
  children: ReactNode;
  /** Texto corto que se muestra al pasar el mouse / enfocar. */
  info: ReactNode;
  /** Variante visual del subrayado. Default "dotted". */
  underline?: KapiuaraAnnotationUnderline;
  /** Tono del resaltado (reusa tokens --kapiuara-*). Default "primary". */
  tone?: KapiuaraAnnotationTone;
  /** Si se pasa, el término es clickeable (cursor pointer + onClick); útil para "ver más". */
  onClick?: () => void;
  /** Contenido rico opcional para un popover (título + cuerpo) en vez del tooltip simple. */
  popover?: { title?: ReactNode; body: ReactNode };
  /**
   * Popover interactivo: el contenido se puede seleccionar/copiar y el mouse puede pasar del término al popover.
   * Cierra con click afuera, Escape o al salir de ambos. Default false (hint efímero, sin eventos de mouse).
   */
  interactive?: boolean;
};

const POP_GAP = 8;
const POP_MARGIN = 8;
/** Grace period (ms) to travel from the term to the popover before it closes. */
const LEAVE_DELAY = 150;

/** Término anotado: texto resaltado que revela info al hover/foco y, opcionalmente, es clickeable. */
export function KapiuaraAnnotation({
  children,
  info,
  underline = "dotted",
  tone = "primary",
  onClick,
  popover,
  interactive = false,
  className,
  "aria-label": ariaLabel,
  ...rest
}: KapiuaraAnnotationProps) {
  const id = useId();
  const termRef = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const popRef = useRef<HTMLSpanElement>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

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
  // Latest `hide` for the document listeners below: they read it through the ref so the
  // effect keeps its [open, interactive] deps instead of re-subscribing on every render.
  const hideRef = useRef(hide);
  hideRef.current = hide;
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
  const { placement: place } = usePlacement({
    open,
    anchor: termRef,
    floatingRef: popRef,
    side: "bottom",
    align: "center",
    offset: POP_GAP,
    margin: POP_MARGIN
  });
  // The popover CSS centers with translateX(-50%): left is its center (`centerX`), not its edge.
  const pos = place
    ? { top: place.top, left: place.centerX, side: place.side === "top" ? "top" : "bottom" }
    : null;

  // Interactive: close on outside press or Escape anywhere (focus may be inside the popover).
  useEffect(() => {
    if (!open || !interactive) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!termRef.current?.contains(t) && !popRef.current?.contains(t)) hideRef.current();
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
    ...rest,
    className: classes,
    onKeyDown,
    onClick,
    // Sólo si se pasa: sin él, el término no lleva un aria-label vacío.
    ...(ariaLabel !== undefined && { "aria-label": ariaLabel }),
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
      <KapiuaraTooltip label={label} prefer="top">
        {term}
      </KapiuaraTooltip>
    );
  }

  const body = popover ?? { body: info };
  const popProps = {
    ...common,
    ref: termRef as never,
    "aria-describedby": joinIds(rest["aria-describedby"], open && id),
    onFocus: show,
    onBlur
  };
  const root = open ? resolveKapiuaraRoot(termRef.current) : null;

  return (
    <span className="kapiuara-annotation-wrap" onMouseEnter={show} onMouseLeave={hideSoon}>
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
            className="kapiuara-annotation__pop"
            data-side={pos?.side ?? "bottom"}
            data-interactive={interactive ? "" : undefined}
            style={{ top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? undefined : "hidden" }}
            tabIndex={interactive ? -1 : undefined}
            onMouseEnter={interactive ? clearTimer : undefined}
            onMouseLeave={interactive ? hideSoon : undefined}
            onBlur={interactive ? onBlur : undefined}
          >
            {body.title && <span className="kapiuara-annotation__title">{body.title}</span>}
            <span className="kapiuara-annotation__body">{body.body}</span>
          </span>,
          root
        )}
    </span>
  );
}
