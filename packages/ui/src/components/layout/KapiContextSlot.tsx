import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import "../navigation/navigation.css";
import { openOnBreakpointCross } from "../../hooks/breakpointOpenLogic";
import { SHELL_MOBILE_QUERY, matchesQuery, useMediaQuery } from "../../hooks/useMediaQuery";
import { useLabels } from "../locale/KapiLocaleProvider";
import { KapiPanelMiniContext, type KapiPanelMiniState } from "../navigation/panelMini";
import { resolveMini, type KapiPanelCollapsedMode } from "../navigation/panelMiniLogic";
import { joinClasses, type KapiRootProps } from "../rootProps";
import type { KapiLabelsOverride } from "../labelsLogic";

/** `className`/`style`/`id` van al contenedor del panel (`.kapi-ctxslot`), no al backdrop móvil. */
export type KapiContextSlotProps = KapiRootProps & {
  /** Título del panel (cabecera). */
  title: ReactNode;
  /** Acciones extra en la cabecera, a la izquierda del botón de plegar. */
  actions?: ReactNode;
  /** Contenido del panel (usa KapiPanelItem, KapiPanelSection…). */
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
   * de íconos (los `KapiPanelItem`, ítems de `KapiContextSections` y cabeceras de `KapiPanelGroup`) con tooltip
   * y avisos. En móvil siempre es un drawer.
   */
  collapsedMode?: KapiPanelCollapsedMode | undefined;
  /** Nombre accesible del `<aside>` del panel; gana sobre `labels.region`. */
  "aria-label"?: string;
  /** Textos de plegar/desplegar. */
  labels?: KapiLabelsOverride<KapiContextSlotLabels> | undefined;
};

/**
 * Panel contextual plegable (OPCIONAL en el shell). Desktop: colapsa su ancho con
 * animación (258px ↔ 44px con botón de reabrir). Móvil: drawer superpuesto con backdrop.
 * Funciona con o sin rail: no depende de él.
 */
/** `region` es el nombre del panel (sin `aria-label`). */
export type KapiContextSlotLabels = { collapse: string; expand: string; region: string };

export const DEFAULT_CONTEXT_SLOT_LABELS: KapiContextSlotLabels = {
  collapse: "Plegar panel",
  expand: "Desplegar panel",
  region: "Panel contextual"
};

export const KapiContextSlot = ({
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
}: KapiContextSlotProps) => {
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
  const miniState = useMemo<KapiPanelMiniState>(
    () => ({ mini, expand: () => setOpen(true), tooltipSide: right ? "left" : "right" }),
    [mini, setOpen, right]
  );

  return (
    <>
      <div
        id={id}
        className={joinClasses(
          "kapi-ctxslot",
          right && "kapi-ctxslot--right",
          !isOpen && "is-collapsed",
          mini && "is-mini kapi-navmini",
          className
        )}
        style={style}
      >
        <div className="kapi-ctxslot__inner">
          <aside className="kapi-ctxpanel" aria-label={ariaLabel}>
            <div className="kapi-ctxpanel__head">
              <span>{title}</span>
              <div className="kapi-ctxpanel__actions">
                {actions}
                <button
                  type="button"
                  className="kapi-paneltoggle"
                  onClick={() => setOpen(false)}
                  aria-label={tx.collapse}
                >
                  <FoldIcon size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
            <KapiPanelMiniContext.Provider value={miniState}>{children}</KapiPanelMiniContext.Provider>
          </aside>
        </div>
        <button
          type="button"
          className="kapi-paneltoggle kapi-ctxslot__reopen"
          onClick={() => setOpen(true)}
          aria-label={tx.expand}
        >
          <ReopenIcon size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      {/* Sólo visible en móvil (drawer): tocar afuera pliega el panel. */}
      <div className="kapi-ctxslot__backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
    </>
  );
};
