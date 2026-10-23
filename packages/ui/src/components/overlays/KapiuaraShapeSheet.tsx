import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import "./overlays.css";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import { focusableWithin } from "../../hooks/focusLogic";
import { joinClasses, type KapiuaraRootProps } from "../rootProps";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

/** `className`/`style`/`id` van al contenedor que se transforma; abierto, `width`/`height` ganan sobre `style`. */
export type KapiuaraShapeSheetProps = KapiuaraRootProps & {
  /** Título del panel abierto. */
  title: string;
  /** Contenido del panel. */
  children: ReactNode;
  /** Ancho del panel abierto (px). */
  width?: number;
  /** Alto del panel abierto (px). */
  height?: number;
  /** aria-label del FAB. Gana sobre `labels.open` ("Abrir"). */
  label?: string;
  /** Textos fijos (botón cerrar). */
  labels?: KapiuaraLabelsOverride<KapiuaraShapeSheetLabels> | undefined;
};

/** ¿La tecla cierra el panel? */
export const isDismissKey = (key: string): boolean => key === "Escape";

/** ¿El target del evento cae fuera de `root`? (sin root o sin target no hay nada que cerrar). */
export const isOutsideTarget = (root: Node | null, target: EventTarget | null): boolean =>
  root !== null && target instanceof Node && !root.contains(target);

/**
 * "Container transform": el FAB circular se TRANSFORMA en panel (tamaño + radio + color).
 * Cierra con el botón, con click fuera y con Escape. El panel es un diálogo no modal: al abrir el foco
 * va al primer enfocable del contenido (o al panel) y al cerrar con el botón o Escape vuelve al FAB.
 */
export type KapiuaraShapeSheetLabels = { close: string; open: string };

export const DEFAULT_SHAPE_SHEET_LABELS: KapiuaraShapeSheetLabels = { close: "Cerrar", open: "Abrir" };

export const KapiuaraShapeSheet = ({
  title,
  children,
  width = 300,
  height = 250,
  label,
  labels,
  className,
  style,
  id
}: KapiuaraShapeSheetProps) => {
  const tx = useLabels("shapeSheet", DEFAULT_SHAPE_SHEET_LABELS, labels);
  const rootRef = useRef<HTMLDivElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  // Al cerrar con el botón o Escape el foco vuelve al FAB; con click fuera no se lo roba al destino.
  const restoreFocus = useRef(false);
  const dismiss = () => {
    restoreFocus.current = true;
    setOpen(false);
  };

  useEffect(() => {
    if (open) {
      (focusableWithin(bodyRef.current)[0] ?? sheetRef.current)?.focus();
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      fabRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e: PointerEvent) => {
      if (isOutsideTarget(rootRef.current, e.target)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isDismissKey(e.key)) {
        restoreFocus.current = true;
        setOpen(false);
      }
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
      id={id}
      className={joinClasses("kapiuara-shape", open && "kapiuara-shape--open", className)}
      style={open ? { ...style, width, height } : style}
    >
      <button
        ref={fabRef}
        type="button"
        className="kapiuara-shape__fab"
        inert={open}
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-label={label ?? tx.open}
      >
        <Plus size={22} strokeWidth={2.4} />
      </button>

      <div
        ref={sheetRef}
        className="kapiuara-shape__sheet"
        inert={!open}
        role="dialog"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="kapiuara-shape__head">
          <span className="kapiuara-shape__title" id={titleId}>
            {title}
          </span>
          <button type="button" className="kapiuara-shape__close" onClick={dismiss} aria-label={tx.close}>
            <Minus size={16} strokeWidth={2.4} />
          </button>
        </div>
        <div className="kapiuara-shape__body" ref={bodyRef}>
          {children}
        </div>
      </div>
    </div>
  );
};
