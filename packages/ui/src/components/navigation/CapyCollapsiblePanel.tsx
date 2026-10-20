import {
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode
} from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { CapyTooltip, type CapyTooltipSide } from "../overlays/CapyTooltip";
import "./navigation.css";
import { joinClasses } from "../rootProps";

export type CapyCollapsiblePanelSide = "left" | "right";

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<aside>`; `style` convive con el ancho propio. */
export type CapyCollapsiblePanelProps = Omit<HTMLAttributes<HTMLElement>, "children" | "onToggle"> & {
  /** Contenido del panel expandido (cuerpo scrolleable). */
  children?: ReactNode;
  /** Contenido de la tira cuando está plegado (usá `CapyCollapsiblePanelStripItem`). */
  strip?: ReactNode;
  /** Cabecera del panel expandido, a la izquierda del botón de plegar. */
  header?: ReactNode;
  /** Estado controlado. Si se omite, el panel maneja el suyo. */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onToggle?: (collapsed: boolean) => void;
  /** Borde del layout donde vive: define el sentido de las flechas y el lado del tooltip. */
  side?: CapyCollapsiblePanelSide;
  /** Ancho expandido (CSS), por defecto 320px. */
  expandedWidth?: number | string;
  /** Ancho de la tira (CSS), por defecto 58px. */
  collapsedWidth?: number | string;
  collapseLabel?: string;
  expandLabel?: string;
};

const toCssSize = (v: number | string): string => (typeof v === "number" ? `${v}px` : v);

/** Lado del tooltip: siempre hacia el interior del layout. */
export const tooltipSideFor = (side: CapyCollapsiblePanelSide): CapyTooltipSide =>
  side === "right" ? "left" : "right";

/** Panel lateral plegable con tira (expandido ~320 / tira ~58). Genérico: el contenido es tuyo. */
export const CapyCollapsiblePanel = ({
  children,
  strip,
  header,
  collapsed,
  defaultCollapsed = false,
  onToggle,
  side = "right",
  expandedWidth = 320,
  collapsedWidth = 58,
  collapseLabel = "Plegar panel",
  expandLabel = "Desplegar panel",
  "aria-label": ariaLabel = "Panel lateral",
  className,
  style: styleProp,
  ...rest
}: CapyCollapsiblePanelProps) => {
  const [inner, setInner] = useState(defaultCollapsed);
  const isCollapsed = collapsed ?? inner;

  const toggle = () => {
    const next = !isCollapsed;
    if (collapsed === undefined) setInner(next);
    onToggle?.(next);
  };

  // Plegar apunta hacia el borde donde vive el panel; desplegar, hacia el interior.
  const FoldIcon = side === "right" ? ChevronsRight : ChevronsLeft;
  const UnfoldIcon = side === "right" ? ChevronsLeft : ChevronsRight;

  const style = {
    ...styleProp,
    "--cpanel-w": toCssSize(isCollapsed ? collapsedWidth : expandedWidth)
  } as CSSProperties;

  return (
    <aside
      {...rest}
      className={joinClasses(`capy-cpanel capy-cpanel--${side}`, isCollapsed && "is-collapsed", className)}
      style={style}
      aria-label={ariaLabel}
    >
      {isCollapsed ? (
        <div className="capy-cpanel__strip">
          <CapyTooltip label={expandLabel} prefer={tooltipSideFor(side)}>
            <button type="button" className="capy-cpanel__fold" onClick={toggle} aria-label={expandLabel}>
              <UnfoldIcon size={15} strokeWidth={2} />
            </button>
          </CapyTooltip>
          {strip}
        </div>
      ) : (
        <>
          <div className="capy-cpanel__head">
            <div className="capy-cpanel__header">{header}</div>
            <button type="button" className="capy-cpanel__fold" onClick={toggle} aria-label={collapseLabel}>
              <FoldIcon size={15} strokeWidth={2} />
            </button>
          </div>
          <div className="capy-cpanel__body">{children}</div>
        </>
      )}
    </aside>
  );
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<button>` (no al envoltorio del tooltip). */
export type CapyCollapsiblePanelStripItemProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "onClick" | "type"
> & {
  /** Ícono (lucide-react). */
  icon: ReactNode;
  /** Texto del tooltip y `aria-label`. */
  label: string;
  active?: boolean;
  onClick?: () => void;
  side?: CapyCollapsiblePanelSide;
};

/** Ícono de la tira con tooltip. */
export const CapyCollapsiblePanelStripItem = ({
  icon,
  label,
  active = false,
  onClick,
  side = "right",
  className,
  ...rest
}: CapyCollapsiblePanelStripItemProps) => (
  <CapyTooltip label={label} prefer={tooltipSideFor(side)}>
    <button
      {...rest}
      type="button"
      className={joinClasses("capy-cpanel__stripbtn", active && "is-on", className)}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {icon}
    </button>
  </CapyTooltip>
);
