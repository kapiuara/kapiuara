import { useEffect, useRef, useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import "./overlays.css";
import { withLabels } from "../labelsLogic";

export type CapyShapeSheetProps = {
  /** Título del panel abierto. */
  title: string;
  /** Contenido del panel. */
  children: ReactNode;
  /** Ancho del panel abierto (px). */
  width?: number;
  /** Alto del panel abierto (px). */
  height?: number;
  /** aria-label del FAB. */
  label?: string;
  /** Textos fijos (botón cerrar). */
  labels?: Partial<CapyShapeSheetLabels>;
};

/** ¿La tecla cierra el panel? */
export const isDismissKey = (key: string): boolean => key === "Escape";

/** ¿El target del evento cae fuera de `root`? (sin root o sin target no hay nada que cerrar). */
export const isOutsideTarget = (root: Node | null, target: EventTarget | null): boolean =>
  root !== null && target instanceof Node && !root.contains(target);

/**
 * "Container transform": el FAB circular se TRANSFORMA en panel (tamaño + radio + color).
 * Cierra con el botón, con click fuera y con Escape.
 */
export type CapyShapeSheetLabels = { close: string };

export const DEFAULT_SHAPE_SHEET_LABELS: CapyShapeSheetLabels = { close: "Cerrar" };

export const CapyShapeSheet = ({
  title,
  children,
  width = 300,
  height = 250,
  label = "Abrir",
  labels
}: CapyShapeSheetProps) => {
  const tx = withLabels(DEFAULT_SHAPE_SHEET_LABELS, labels);
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e: PointerEvent) => {
      if (isOutsideTarget(rootRef.current, e.target)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isDismissKey(e.key)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    // width/height del panel abierto son props: el único inline inevitable
    <div
      ref={rootRef}
      className={`capy-shape${open ? " capy-shape--open" : ""}`}
      style={open ? { width, height } : undefined}
    >
      <button
        type="button"
        className="capy-shape__fab"
        inert={open}
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-label={label}
      >
        <Plus size={22} strokeWidth={2.4} />
      </button>

      <div className="capy-shape__sheet" inert={!open}>
        <div className="capy-shape__head">
          <span className="capy-shape__title">{title}</span>
          <button
            type="button"
            className="capy-shape__close"
            onClick={() => setOpen(false)}
            aria-label={tx.close}
          >
            <Minus size={16} strokeWidth={2.4} />
          </button>
        </div>
        <div className="capy-shape__body">{children}</div>
      </div>
    </div>
  );
};

export default CapyShapeSheet;
