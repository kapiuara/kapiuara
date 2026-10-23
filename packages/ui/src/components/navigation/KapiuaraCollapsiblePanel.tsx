import {
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode
} from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { KapiuaraTooltip, type KapiuaraTooltipSide } from "../overlays/KapiuaraTooltip";
import "./navigation.css";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type KapiuaraCollapsiblePanelLabels = {
  /** Botón de plegar (sin `collapseLabel`). */
  collapse: string;
  /** Botón de desplegar (sin `expandLabel`). */
  expand: string;
  /** Nombre del `<aside>` (sin `aria-label`). */
  region: string;
};

export const DEFAULT_COLLAPSIBLE_PANEL_LABELS: KapiuaraCollapsiblePanelLabels = {
  collapse: "Plegar panel",
  expand: "Desplegar panel",
  region: "Panel lateral"
};

export type KapiuaraCollapsiblePanelSide = "left" | "right";

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van al `<aside>`; `style` convive con el ancho propio. El
 * `onToggle` nativo se omite a propósito: así un `onToggle` viejo (hoy `onCollapsedChange`) no compila.
 */
export type KapiuaraCollapsiblePanelProps = Omit<HTMLAttributes<HTMLElement>, "children" | "onToggle"> & {
  /** Contenido del panel expandido (cuerpo scrolleable). */
  children?: ReactNode;
  /** Contenido de la tira cuando está plegado (usa `KapiuaraCollapsiblePanelStripItem`). */
  strip?: ReactNode;
  /** Cabecera del panel expandido, a la izquierda del botón de plegar. */
  header?: ReactNode;
  /** Estado controlado. Si se omite, el panel maneja el suyo. */
  collapsed?: boolean;
  /** Estado inicial plegado (no controlado). */
  defaultCollapsed?: boolean;
  /** Se llama al plegar (`true`) o desplegar (`false`) con el estado pedido. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Borde del layout donde vive: define el sentido de las flechas y el lado del tooltip. */
  side?: KapiuaraCollapsiblePanelSide;
  /** Ancho expandido (CSS), por defecto 320px. */
  expandedWidth?: number | string;
  /** Ancho de la tira (CSS), por defecto 58px. */
  collapsedWidth?: number | string;
  /** Gana sobre `labels.collapse`. */
  collapseLabel?: string;
  /** Gana sobre `labels.expand`. */
  expandLabel?: string;
  /** Textos fijos (clave `collapsiblePanel`); `aria-label` gana sobre `region`. */
  labels?: KapiuaraLabelsOverride<KapiuaraCollapsiblePanelLabels> | undefined;
};

const toCssSize = (v: number | string): string => (typeof v === "number" ? `${v}px` : v);

/** Lado del tooltip: siempre hacia el interior del layout. */
export const tooltipSideFor = (side: KapiuaraCollapsiblePanelSide): KapiuaraTooltipSide =>
  side === "right" ? "left" : "right";

/** Panel lateral plegable con tira (expandido ~320 / tira ~58). Genérico: el contenido es tuyo. */
export const KapiuaraCollapsiblePanel = ({
  children,
  strip,
  header,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  side = "right",
  expandedWidth = 320,
  collapsedWidth = 58,
  collapseLabel: collapseLabelProp,
  expandLabel: expandLabelProp,
  "aria-label": ariaLabelProp,
  labels,
  className,
  style: styleProp,
  ...rest
}: KapiuaraCollapsiblePanelProps) => {
  const tx = useLabels("collapsiblePanel", DEFAULT_COLLAPSIBLE_PANEL_LABELS, labels);
  const collapseLabel = collapseLabelProp ?? tx.collapse;
  const expandLabel = expandLabelProp ?? tx.expand;
  const ariaLabel = ariaLabelProp ?? tx.region;
  const [inner, setInner] = useState(defaultCollapsed);
  const isCollapsed = collapsed ?? inner;
  // The fold button is replaced when the panel toggles: move focus to its counterpart.
  const foldRef = useRef<HTMLButtonElement>(null);
  // Pedido de foco del último toggle del usuario (`next` = estado pedido). Siempre provoca un render: en el
  // layout effect siguiente se enfoca el botón nuevo sólo si el estado cambió de verdad (un padre controlado
  // puede rechazarlo) y el pedido se descarta igual, así un cambio programático posterior no roba el foco.
  const [refocusFold, setRefocusFold] = useState<{ next: boolean } | null>(null);
  useLayoutEffect(() => {
    if (!refocusFold) return;
    if (isCollapsed === refocusFold.next) foldRef.current?.focus();
    setRefocusFold(null);
  }, [refocusFold, isCollapsed]);

  const toggle = () => {
    const next = !isCollapsed;
    setRefocusFold({ next });
    if (collapsed === undefined) setInner(next);
    onCollapsedChange?.(next);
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
      className={joinClasses(
        `kapiuara-cpanel kapiuara-cpanel--${side}`,
        isCollapsed && "is-collapsed",
        className
      )}
      style={style}
      aria-label={ariaLabel}
    >
      {isCollapsed ? (
        <div className="kapiuara-cpanel__strip">
          <KapiuaraTooltip label={expandLabel} prefer={tooltipSideFor(side)}>
            <button
              ref={foldRef}
              type="button"
              className="kapiuara-cpanel__fold"
              onClick={toggle}
              aria-label={expandLabel}
            >
              <UnfoldIcon size={15} strokeWidth={2} />
            </button>
          </KapiuaraTooltip>
          {strip}
        </div>
      ) : (
        <>
          <div className="kapiuara-cpanel__head">
            <div className="kapiuara-cpanel__header">{header}</div>
            <button
              ref={foldRef}
              type="button"
              className="kapiuara-cpanel__fold"
              onClick={toggle}
              aria-label={collapseLabel}
            >
              <FoldIcon size={15} strokeWidth={2} />
            </button>
          </div>
          <div className="kapiuara-cpanel__body">{children}</div>
        </>
      )}
    </aside>
  );
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<button>` (no al envoltorio del tooltip). */
export type KapiuaraCollapsiblePanelStripItemProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "onClick" | "type"
> & {
  /** Ícono (lucide-react). */
  icon: ReactNode;
  /** Texto del tooltip y `aria-label`. */
  label: string;
  /** Marca el ícono como activo (resaltado y `aria-pressed`). */
  active?: boolean;
  /** Click en el ícono. */
  onClick?: () => void;
  /** Borde donde vive el panel (el mismo `side` del `KapiuaraCollapsiblePanel`): el tooltip abre hacia el interior. */
  side?: KapiuaraCollapsiblePanelSide;
};

/** Ícono de la tira con tooltip. */
export const KapiuaraCollapsiblePanelStripItem = ({
  icon,
  label,
  active = false,
  onClick,
  side = "right",
  className,
  ...rest
}: KapiuaraCollapsiblePanelStripItemProps) => (
  <KapiuaraTooltip label={label} prefer={tooltipSideFor(side)}>
    <button
      {...rest}
      type="button"
      className={joinClasses("kapiuara-cpanel__stripbtn", active && "is-on", className)}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {icon}
    </button>
  </KapiuaraTooltip>
);
