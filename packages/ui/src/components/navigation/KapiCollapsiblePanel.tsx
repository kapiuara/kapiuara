import {
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref
} from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { KapiTooltip, type KapiTooltipSide } from "../overlays/KapiTooltip";
import "./KapiCollapsiblePanel.css";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import { COLLAPSIBLE_PANEL_SLOTS } from "./collapsiblePanelSlots";
import type { KapiClassNames } from "../slotCatalog";

export type KapiCollapsiblePanelLabels = {
  /** Botón de plegar (sin `collapseLabel`). */
  collapse: string;
  /** Botón de desplegar (sin `expandLabel`). */
  expand: string;
  /** Nombre del `<aside>` (sin `aria-label`). */
  region: string;
};

export const DEFAULT_COLLAPSIBLE_PANEL_LABELS: KapiCollapsiblePanelLabels = {
  collapse: "Plegar panel",
  expand: "Desplegar panel",
  region: "Panel lateral"
};

export type KapiCollapsiblePanelSide = "left" | "right";

/** Partes de `KapiCollapsiblePanel` que acepta `classNames`. */
export type KapiCollapsiblePanelClassNames = KapiClassNames<"collapsiblePanel">;

/**
 * Atributos nativos (`id`, `style`, `data-*`…) van al `<aside>`; `style` convive con el ancho propio. El
 * `onToggle` nativo se omite a propósito: así un `onToggle` viejo (hoy `onCollapsedChange`) no compila.
 */
export type KapiCollapsiblePanelProps = Omit<HTMLAttributes<HTMLElement>, "children" | "onToggle"> & {
  /** Clases por parte: `classNames={{ root: "mio" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiCollapsiblePanelClassNames | undefined;
  /** Ref al `<aside>` raíz del panel. */
  ref?: Ref<HTMLElement> | undefined;
  /** Contenido del panel expandido (cuerpo scrolleable). */
  children?: ReactNode;
  /** Contenido de la tira cuando está plegado (usa `KapiCollapsiblePanelStripItem`). */
  strip?: ReactNode;
  /** Cabecera del panel expandido, a la izquierda del botón de plegar. */
  header?: ReactNode;
  /** Estado controlado. Si se omite, el panel maneja el suyo. */
  collapsed?: boolean | undefined;
  /** Estado inicial plegado (no controlado). */
  defaultCollapsed?: boolean | undefined;
  /** Se llama al plegar (`true`) o desplegar (`false`) con el estado pedido. */
  onCollapsedChange?: ((collapsed: boolean) => void) | undefined;
  /** Borde del layout donde vive: define el sentido de las flechas y el lado del tooltip. */
  side?: KapiCollapsiblePanelSide | undefined;
  /** Ancho expandido (CSS), por defecto 320px. */
  expandedWidth?: number | string | undefined;
  /** Ancho de la tira (CSS), por defecto 58px. */
  collapsedWidth?: number | string | undefined;
  /** Gana sobre `labels.collapse`. */
  collapseLabel?: string | undefined;
  /** Gana sobre `labels.expand`. */
  expandLabel?: string | undefined;
  /** Textos fijos (clave `collapsiblePanel`); `aria-label` gana sobre `region`. */
  labels?: KapiLabelsOverride<KapiCollapsiblePanelLabels> | undefined;
};

const toCssSize = (v: number | string): string => (typeof v === "number" ? `${v}px` : v);

/**
 * Lado del tooltip: siempre hacia el interior del layout. Lógico, porque el panel también lo es (en RTL
 * el panel `left` se dibuja a la derecha y su tooltip abre hacia la izquierda).
 */
export const tooltipSideFor = (side: KapiCollapsiblePanelSide): KapiTooltipSide =>
  side === "right" ? "start" : "end";

/** Panel lateral plegable con tira (expandido ~320 / tira ~58). Genérico: el contenido es tuyo. */
export const KapiCollapsiblePanel = ({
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
  classNames,
  style: styleProp,
  ...rest
}: KapiCollapsiblePanelProps) => {
  const tx = useLabels("collapsiblePanel", DEFAULT_COLLAPSIBLE_PANEL_LABELS, labels);
  const collapseLabel = collapseLabelProp ?? tx.collapse;
  const expandLabel = expandLabelProp ?? tx.expand;
  const ariaLabel = ariaLabelProp ?? tx.region;
  const [isCollapsed, setCollapsed] = useControllableState(collapsed, defaultCollapsed, onCollapsedChange);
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
    setCollapsed(next);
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
      {...slot(
        COLLAPSIBLE_PANEL_SLOTS,
        "root",
        classNames,
        `kapi-cpanel--${side}`,
        isCollapsed && "is-collapsed",
        className
      )}
      style={style}
      aria-label={ariaLabel}
    >
      {isCollapsed ? (
        <div {...slot(COLLAPSIBLE_PANEL_SLOTS, "strip", classNames)}>
          <KapiTooltip label={expandLabel} prefer={tooltipSideFor(side)}>
            <button
              ref={foldRef}
              type="button"
              {...slot(COLLAPSIBLE_PANEL_SLOTS, "fold", classNames)}
              onClick={toggle}
              aria-label={expandLabel}
            >
              <UnfoldIcon size={15} strokeWidth={2} />
            </button>
          </KapiTooltip>
          {strip}
        </div>
      ) : (
        <>
          <div {...slot(COLLAPSIBLE_PANEL_SLOTS, "head", classNames)}>
            <div {...slot(COLLAPSIBLE_PANEL_SLOTS, "header", classNames)}>{header}</div>
            <button
              ref={foldRef}
              type="button"
              {...slot(COLLAPSIBLE_PANEL_SLOTS, "fold", classNames)}
              onClick={toggle}
              aria-label={collapseLabel}
            >
              <FoldIcon className="kapi-flip-rtl" size={15} strokeWidth={2} />
            </button>
          </div>
          <div {...slot(COLLAPSIBLE_PANEL_SLOTS, "body", classNames)}>{children}</div>
        </>
      )}
    </aside>
  );
};

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<button>` (no al envoltorio del tooltip). */
export type KapiCollapsiblePanelStripItemProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "onClick" | "type"
> & {
  /** Ref al `<button>` del ítem. */
  ref?: Ref<HTMLButtonElement> | undefined;
  /** Ícono (lucide-react). */
  icon: ReactNode;
  /** Texto del tooltip y `aria-label`. */
  label: string;
  /** Marca el ícono como activo (resaltado y `aria-pressed`). */
  active?: boolean | undefined;
  /** Click en el ícono. */
  onClick?: (() => void) | undefined;
  /** Borde donde vive el panel (el mismo `side` del `KapiCollapsiblePanel`): el tooltip abre hacia el interior. */
  side?: KapiCollapsiblePanelSide | undefined;
};

/** Ícono de la tira con tooltip. */
export const KapiCollapsiblePanelStripItem = ({
  icon,
  label,
  active = false,
  onClick,
  side = "right",
  className,
  ...rest
}: KapiCollapsiblePanelStripItemProps) => (
  <KapiTooltip label={label} prefer={tooltipSideFor(side)}>
    <button
      {...rest}
      type="button"
      className={joinClasses("kapi-cpanel__stripbtn", active && "is-on", className)}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {icon}
    </button>
  </KapiTooltip>
);
