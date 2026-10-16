import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CapyTooltip } from "../overlays/CapyTooltip";
import {
  annotationClasses,
  annotationRole,
  type AnnotationTone,
  type AnnotationUnderline
} from "./annotationLogic";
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
  className?: string;
  /** Etiqueta accesible si `info`/children no alcanzan. */
  ariaLabel?: string;
};

const POP_HEIGHT_ESTIMATE = 120;

/** Término anotado: texto resaltado que revela info al hover/foco y, opcionalmente, es clickeable. */
export function CapyAnnotation({
  children,
  info,
  underline = "dotted",
  tone = "primary",
  onClick,
  popover,
  className,
  ariaLabel
}: CapyAnnotationProps) {
  const id = useId();
  const termRef = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [side, setSide] = useState<"top" | "bottom">("bottom");

  const { element, tabIndex, mode } = annotationRole(onClick, popover, info);
  const classes = annotationClasses({ underline, tone, clickable: !!onClick, className });

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      setDismissed(true);
    }
  };
  const show = () => {
    setDismissed(false);
    const el = termRef.current;
    if (el)
      setSide(
        el.getBoundingClientRect().bottom + POP_HEIGHT_ESTIMATE > window.innerHeight ? "top" : "bottom"
      );
    setOpen(true);
  };
  const hide = () => {
    setOpen(false);
    setDismissed(false);
  };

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
    onBlur: hide
  };

  return (
    <span className="capy-annotation-wrap" onMouseEnter={show} onMouseLeave={hide}>
      {element === "button" ? (
        <button {...popProps} type="button">
          {children}
        </button>
      ) : (
        <span {...popProps} tabIndex={tabIndex}>
          {children}
        </span>
      )}
      {open && (
        <span id={id} role="tooltip" className="capy-annotation__pop" data-side={side}>
          {body.title && <span className="capy-annotation__title">{body.title}</span>}
          <span className="capy-annotation__body">{body.body}</span>
        </span>
      )}
    </span>
  );
}

export default CapyAnnotation;
