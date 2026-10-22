import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import "../navigation/navigation.css";
import { openOnBreakpointCross } from "../../hooks/breakpointOpenLogic";
import { SHELL_MOBILE_QUERY, matchesQuery, useMediaQuery } from "../../hooks/useMediaQuery";
import { useLabels } from "../locale/CapyLocaleProvider";
import { CapyPanelMiniContext, type CapyPanelMiniState } from "../navigation/panelMini";
import { resolveMini, type CapyPanelCollapsedMode } from "../navigation/panelMiniLogic";
import { joinClasses, type CapyRootProps } from "../rootProps";
import type { CapyLabelsOverride } from "../labelsLogic";

/** `className`/`style`/`id` van al contenedor del panel (`.capy-ctxslot`), no al backdrop móvil. */
export type CapyContextSlotProps = CapyRootProps & {
  /** Título del panel (cabecera). */
  title: ReactNode;
  /** Acciones extra en la cabecera, a la izquierda del botón de plegar. */
  actions?: ReactNode;
  /** Contenido del panel (usa CapyPanelItem, CapyPanelSection…). */
  children?: ReactNode;
  /** Estado controlado. Si se omite, el slot maneja su propio estado. */
  open?: boolean;
  /** Estado inicial no controlado. Por defecto: abierto en desktop, cerrado en móvil. */
  defaultOpen?: boolean;
  /** Se llama con el estado nuevo al plegar o desplegar. */
  onOpenChange?: (open: boolean) => void;
  /** Lado del contenido donde se ubica el panel. Por defecto "left". */
  side?: "left" | "right";
  /**
   * Cómo queda plegado en desktop: `hidden` (default) lo oculta y deja el botón de reabrir; `mini` deja una tira
   * de íconos (los `CapyPanelItem`, ítems de `CapyContextSections` y cabeceras de `CapyPanelGroup`) con tooltip
   * y avisos. En móvil siempre es un drawer.
   */
  collapsedMode?: CapyPanelCollapsedMode | undefined;
  /** Nombre accesible del `<aside>` del panel; gana sobre `labels.region`. */
  "aria-label"?: string;
  /** Textos de plegar/desplegar. */
  labels?: CapyLabelsOverride<CapyContextSlotLabels> | undefined;
};

/**
 * Panel contextual plegable (OPCIONAL en el shell). Desktop: colapsa su ancho con
 * animación (258px ↔ 44px con botón de reabrir). Móvil: drawer superpuesto con backdrop.
 * Funciona con o sin rail: no depende de él.
 */
/** `region` es el nombre del panel (sin `aria-label`). */
export type CapyContextSlotLabels = { collapse: string; expand: string; region: string };

export const DEFAULT_CONTEXT_SLOT_LABELS: CapyContextSlotLabels = {
  collapse: "Plegar panel",
  expand: "Desplegar panel",
  region: "Panel contextual"
};

export const CapyContextSlot = ({
  title,
  actions,
  children,
  open,
  defaultOpen,
  onOpenChange,
  side = "left",
  collapsedMode = "hidden",
  "aria-label": ariaLabelProp,
  labels,
  className,
  style,
  id
}: CapyContextSlotProps) => {
  const tx = useLabels("contextSlot", DEFAULT_CONTEXT_SLOT_LABELS, labels);
  const ariaLabel = ariaLabelProp ?? tx.region;
  const right = side === "right";
  // Collapsing moves the panel toward its own edge; reopening points back to the content.
  const FoldIcon = right ? ChevronsRight : ChevronsLeft;
  const ReopenIcon = right ? ChevronsLeft : ChevronsRight;
  const [inner, setInner] = useState<boolean>(() => defaultOpen ?? !matchesQuery(SHELL_MOBILE_QUERY));
  const isOpen = open ?? inner;

  const setOpen = useCallback(
    (next: boolean) => {
      if (open === undefined) setInner(next);
      onOpenChange?.(next);
    },
    [open, onOpenChange]
  );

  // Cruce del breakpoint móvil (rotar, redimensionar): móvil cierra el drawer; al volver a
  // desktop se restaura el estado que tenía ahí. Este efecto va ANTES del que recuerda el
  // estado de desktop, para leerlo antes de que se pise con el cerrado de móvil.
  const mobile = useMediaQuery(SHELL_MOBILE_QUERY);
  const wasMobile = useRef(mobile);
  const lastDesktopOpen = useRef(mobile ? (defaultOpen ?? true) : isOpen);
  useEffect(() => {
    const next = openOnBreakpointCross(wasMobile.current, mobile, lastDesktopOpen.current);
    wasMobile.current = mobile;
    if (next !== null && next !== isOpen) setOpen(next);
  }, [mobile, isOpen, setOpen]);
  useEffect(() => {
    if (!mobile) lastDesktopOpen.current = isOpen;
  }, [mobile, isOpen]);

  const mini = resolveMini({ collapsedMode, open: isOpen, mobile });
  const miniState = useMemo<CapyPanelMiniState>(
    () => ({ mini, expand: () => setOpen(true), tooltipSide: right ? "left" : "right" }),
    [mini, setOpen, right]
  );

  return (
    <>
      <div
        id={id}
        className={joinClasses(
          "capy-ctxslot",
          right && "capy-ctxslot--right",
          !isOpen && "is-collapsed",
          mini && "is-mini capy-navmini",
          className
        )}
        style={style}
      >
        <div className="capy-ctxslot__inner">
          <aside className="capy-ctxpanel" aria-label={ariaLabel}>
            <div className="capy-ctxpanel__head">
              <span>{title}</span>
              <div className="capy-ctxpanel__actions">
                {actions}
                <button
                  type="button"
                  className="capy-paneltoggle"
                  onClick={() => setOpen(false)}
                  aria-label={tx.collapse}
                >
                  <FoldIcon size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
            <CapyPanelMiniContext.Provider value={miniState}>{children}</CapyPanelMiniContext.Provider>
          </aside>
        </div>
        <button
          type="button"
          className="capy-paneltoggle capy-ctxslot__reopen"
          onClick={() => setOpen(true)}
          aria-label={tx.expand}
        >
          <ReopenIcon size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      {/* Sólo visible en móvil (drawer): tocar afuera pliega el panel. */}
      <div className="capy-ctxslot__backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
    </>
  );
};
