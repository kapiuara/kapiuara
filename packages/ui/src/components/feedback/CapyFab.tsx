import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from "react";
import { createPortal } from "react-dom";
import { Plus } from "lucide-react";
import "./feedback.css";
import { clampFabPosition, isDragMove, type FabPosition } from "./fabLogic";
import { useSuaveRoot } from "../../hooks/suaveRoot";
import type { CapyRootProps } from "../rootProps";
import { useLabels } from "../locale/CapyLocaleProvider";
import type { CapyLabelsOverride } from "../labelsLogic";

export type CapyFabAction = {
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
};

export type CapyFabPlacement = "br" | "bl" | "tr" | "tl";

export type CapyFabLabels = {
  /** Nombre accesible del botón principal (sin `label`). */
  action: string;
};

export const DEFAULT_FAB_LABELS: CapyFabLabels = { action: "Acción" };

/** `className`/`style`/`id` van al contenedor flotante (portaleado); la posición arrastrada gana sobre `style`. */
export type CapyFabProps = CapyRootProps & {
  /** Con acciones, el FAB se vuelve speed-dial. */
  actions?: CapyFabAction[] | undefined;
  /** Ícono del botón principal. */
  icon?: ReactNode | undefined;
  /** Etiqueta accesible del botón principal; gana sobre `labels.action`. */
  label?: string | undefined;
  /** Textos fijos (clave `fab`). */
  labels?: CapyLabelsOverride<CapyFabLabels> | undefined;
  /** Click del botón único (sin `actions`). */
  onClick?: (() => void) | undefined;
  /** Esquina del viewport donde se ubica: `br` · `bl` · `tr` · `tl` (abajo/arriba, derecha/izquierda). */
  position?: CapyFabPlacement | undefined;
  /** Permite arrastrarlo (queda siempre dentro del viewport). */
  draggable?: boolean | undefined;
};

/** Botón flotante: único o speed-dial; arrastrable con clamp al viewport; cierra al click afuera / Escape. */
export const CapyFab = ({
  actions = [],
  icon,
  label: labelProp,
  labels,
  onClick,
  position = "br",
  draggable = false,
  className,
  style: styleProp,
  id
}: CapyFabProps) => {
  const tx = useLabels("fab", DEFAULT_FAB_LABELS, labels);
  const label = labelProp ?? tx.action;
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<FabPosition | null>(null);
  const [dragging, setDragging] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const root = useSuaveRoot();
  const speed = actions.length > 0;

  const clampNow = useCallback((p: FabPosition): FabPosition => {
    const el = wrapRef.current;
    if (!el) return p;
    const r = el.getBoundingClientRect();
    return clampFabPosition(
      p,
      { width: r.width, height: r.height },
      { width: window.innerWidth, height: window.innerHeight }
    );
  }, []);

  // Cerrar el speed-dial al click afuera o con Escape.
  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Si la ventana se achica, reacomodar el FAB movido.
  useEffect(() => {
    if (!pos) return undefined;
    const onResize = () => setPos((p) => (p ? clampNow(p) : p));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [pos, clampNow]);

  const onDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!draggable || e.button !== 0 || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const start = { mx: e.clientX, my: e.clientY, x: rect.left, y: rect.top, moved: false };
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - start.mx;
      const dy = ev.clientY - start.my;
      if (isDragMove(dx, dy)) start.moved = true;
      if (start.moved) {
        setDragging(true);
        setPos(clampNow({ x: start.x + dx, y: start.y + dy }));
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      dragged.current = start.moved;
      setDragging(false);
      setTimeout(() => {
        dragged.current = false;
      }, 0);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const mainClick = () => {
    if (dragged.current) return;
    if (speed) setOpen((o) => !o);
    else onClick?.();
  };

  if (!root) return null;

  const style = pos ? { ...styleProp, left: pos.x, top: pos.y, right: "auto", bottom: "auto" } : styleProp;
  const cls = [
    "capy-fab-wrap",
    `capy-fab-wrap--${position}`,
    draggable && "is-draggable",
    dragging && "is-dragging",
    className
  ]
    .filter(Boolean)
    .join(" ");

  return createPortal(
    <div ref={wrapRef} id={id} className={cls} style={style}>
      {speed && (
        <div className={`capy-fab-actions${open ? " is-open" : ""}`}>
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              className="capy-fab-act"
              tabIndex={open ? 0 : -1}
              onClick={() => {
                a.onClick?.();
                setOpen(false);
              }}
            >
              <span className="capy-fab-act__label">{a.label}</span>
              <span className="capy-fab-act__btn">{a.icon}</span>
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className="capy-fab-main"
        onPointerDown={onDown}
        onClick={mainClick}
        aria-label={label}
        aria-expanded={speed ? open : undefined}
      >
        <span className={`capy-fab-main__ico${speed && open ? " is-open" : ""}`}>
          {icon ?? <Plus size={24} strokeWidth={2.4} />}
        </span>
      </button>
    </div>,
    root
  );
};
