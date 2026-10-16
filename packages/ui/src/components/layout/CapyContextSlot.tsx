import { useCallback, useState, type ReactNode } from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import "../navigation/navigation.css";
import { SHELL_MOBILE_QUERY, matchesQuery } from "../../hooks/useMediaQuery";

export type CapyContextSlotProps = {
  /** Título del panel (cabecera). */
  title: ReactNode;
  /** Acciones extra en la cabecera, a la izquierda del botón de plegar. */
  actions?: ReactNode;
  /** Contenido del panel (usá CapyPanelItem, CapyPanelSection…). */
  children?: ReactNode;
  /** Estado controlado. Si se omite, el slot maneja su propio estado. */
  open?: boolean;
  /** Estado inicial no controlado. Por defecto: abierto en desktop, cerrado en móvil. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Lado del contenido donde se ubica el panel. Por defecto "left". */
  side?: "left" | "right";
  "aria-label"?: string;
};

/**
 * Panel contextual plegable (OPCIONAL en el shell). Desktop: colapsa su ancho con
 * animación (258px ↔ 44px con botón de reabrir). Móvil: drawer superpuesto con backdrop.
 * Funciona con o sin rail: no depende de él.
 */
export const CapyContextSlot = ({
  title,
  actions,
  children,
  open,
  defaultOpen,
  onOpenChange,
  side = "left",
  "aria-label": ariaLabel = "Panel contextual"
}: CapyContextSlotProps) => {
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

  return (
    <>
      <div className={`capy-ctxslot${right ? " capy-ctxslot--right" : ""}${isOpen ? "" : " is-collapsed"}`}>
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
                  aria-label="Plegar panel"
                >
                  <FoldIcon size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>
            </div>
            {children}
          </aside>
        </div>
        <button
          type="button"
          className="capy-paneltoggle capy-ctxslot__reopen"
          onClick={() => setOpen(true)}
          aria-label="Desplegar panel"
        >
          <ReopenIcon size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      {/* Sólo visible en móvil (drawer): tocar afuera pliega el panel. */}
      <div className="capy-ctxslot__backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
    </>
  );
};

export default CapyContextSlot;
