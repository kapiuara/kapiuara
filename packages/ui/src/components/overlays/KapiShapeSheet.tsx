import { useEffect, useId, useRef, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import "./KapiShapeSheet.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import { focusableWithin } from "../../hooks/focusLogic";
import type { KapiRootProps } from "../rootProps";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { SHAPE_SHEET_SLOTS as SLOTS } from "./shapeSheetSlots";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useControllableState } from "../../hooks/useControllableState";
import { useDismiss } from "../../hooks/useDismiss";

/** Partes de `KapiShapeSheet` que acepta `classNames`: `root`, `fab`, `sheet`, `head`, `title`, `close` y `body`. */
export type KapiShapeSheetClassNames = KapiClassNames<"shapeSheet">;

/** `className`/`style`/`id` van al contenedor que se transforma; abierto, `width`/`height` ganan sobre `style`. */
export type KapiShapeSheetProps = KapiRootProps<HTMLDivElement> & {
  /** Título del panel abierto. */
  title: string;
  /** Contenido del panel. */
  children: ReactNode;
  /** Ancho del panel abierto (px). */
  width?: number | undefined;
  /** Alto del panel abierto (px). */
  height?: number | undefined;
  /** aria-label del FAB. Gana sobre `labels.open` ("Abrir"). */
  label?: string | undefined;
  /** Textos fijos (botón cerrar). */
  labels?: KapiLabelsOverride<KapiShapeSheetLabels> | undefined;
  /** Panel abierto. Controlado (mismos nombres que `KapiFab`). */
  open?: boolean | undefined;
  /** Abierto al montar (no controlado). @default false */
  defaultOpen?: boolean | undefined;
  /** Se llama al abrir o cerrar (FAB, botón cerrar, Escape, click afuera). */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Clases por parte: `classNames={{ head: "mi-cabecera" }}`. Se suman a las propias; `root` se suma a `className`. */
  classNames?: KapiShapeSheetClassNames | undefined;
};

/**
 * "Container transform": el FAB circular se TRANSFORMA en panel (tamaño + radio + color).
 * Cierra con el botón, con click fuera y con Escape. El panel es un diálogo no modal: al abrir el foco
 * va al primer enfocable del contenido (o al panel) y al cerrar con el botón o Escape vuelve al FAB.
 * El estado abierto usa los nombres de `KapiFab` (`open` / `defaultOpen` / `onOpenChange`).
 *
 * No se fusiona con el `panel` de `KapiFab` a propósito: el Fab vive portaleado y fijo en un rincón
 * del viewport (y se arrastra), mientras que la hoja va EN el flujo de la página y es el propio
 * contenedor el que crece; meter la transformación en el Fab cambiaría dónde se dibuja la hoja.
 */
export type KapiShapeSheetLabels = { close: string; open: string };

export const DEFAULT_SHAPE_SHEET_LABELS: KapiShapeSheetLabels = { close: "Cerrar", open: "Abrir" };

export const KapiShapeSheet = ({
  title,
  children,
  width = 300,
  height = 250,
  label,
  labels,
  className,
  style,
  id,
  ref,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  classNames
}: KapiShapeSheetProps) => {
  const tx = useLabels("shapeSheet", DEFAULT_SHAPE_SHEET_LABELS, labels);
  const rootRef = useRef<HTMLDivElement>(null);
  const rootRefs = useMergedRefs(rootRef, ref);
  const fabRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [open, commitOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  // Los listeners del documento leen el último valor y el último `onOpenChange` sin re-suscribirse.
  const openRef = useRef(open);
  openRef.current = open;
  const setOpen = (next: boolean) => {
    if (next !== openRef.current) commitOpen(next);
  };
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

  const onLayerKeyDown = useDismiss(open, {
    zones: [rootRef],
    onDismiss: (reason) => {
      if (reason === "escape") restoreFocus.current = true;
      setOpen(false);
    }
  });

  return (
    // width/height del panel abierto son props: el único inline inevitable
    <div
      ref={rootRefs}
      id={id}
      {...slot(SLOTS, "root", classNames, open && "kapi-shape--open", className)}
      style={open ? { ...style, width, height } : style}
      onKeyDown={onLayerKeyDown}
    >
      <button
        ref={fabRef}
        type="button"
        {...slot(SLOTS, "fab", classNames)}
        inert={open}
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-label={label ?? tx.open}
      >
        <Plus size={22} strokeWidth={2.4} />
      </button>

      <div
        ref={sheetRef}
        {...slot(SLOTS, "sheet", classNames)}
        inert={!open}
        role="dialog"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div {...slot(SLOTS, "head", classNames)}>
          <span {...slot(SLOTS, "title", classNames)} id={titleId}>
            {title}
          </span>
          <button type="button" {...slot(SLOTS, "close", classNames)} onClick={dismiss} aria-label={tx.close}>
            <Minus size={16} strokeWidth={2.4} />
          </button>
        </div>
        <div {...slot(SLOTS, "body", classNames)} ref={bodyRef}>
          {children}
        </div>
      </div>
    </div>
  );
};
