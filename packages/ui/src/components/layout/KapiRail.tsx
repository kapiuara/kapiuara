import { useCallback, type HTMLAttributes, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { SHELL_MOBILE_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { KapiTooltip } from "../overlays/KapiTooltip";
import { KapiNavBadge } from "../navigation/KapiNavBadge";
import { navBadgeA11yText } from "../navigation/navBadgeLogic";
import {
  isRailSeparator,
  railClasses,
  railItemClasses,
  railShowsTooltip,
  splitRailEntries,
  type KapiRailEntry,
  type KapiRailItem,
  type KapiRailPinned,
  type KapiRailSeparator,
  type KapiRailZone,
  type KapiRailVariant
} from "./railLogic";
import "./KapiRail.css";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiLinkLabels } from "../locale/linkLabels";
import type { KapiLabelsOverride } from "../labelsLogic";

export type { KapiRailEntry, KapiRailItem, KapiRailPinned, KapiRailSeparator, KapiRailVariant, KapiRailZone };

export type KapiRailLabels = {
  /** Nombre accesible del `<nav>` (sin `aria-label`). */
  navigation: string;
};

export const DEFAULT_RAIL_LABELS: KapiRailLabels = { navigation: "Navegación principal" };

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<nav>`. `Id` se infiere de `items`. */
export type KapiRailProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "onSelect"
> & {
  /**
   * Ítems del rail. Intercala `{ separator: true }` para dibujar un divisor entre grupos. Con `pinned: "start"`
   * o `"end"` el ítem queda fijo arriba o abajo; el resto va en la zona del medio, la única que scrollea.
   */
  items: KapiRailEntry<Id>[];
  /** id del ítem activo (controlado por la app: derívalo de tu router). */
  activeId?: Id;
  /** Se llama con el `id` del ítem clickeado (la app navega y actualiza `activeId`). */
  onSelect?: (id: Id) => void;
  /** Marca arriba del rail (logo / inicial). Siempre fija. */
  brand?: ReactNode;
  /** Zona inferior (cuenta, tema…). Se pega al fondo del rail y siempre queda fija. */
  footer?: ReactNode;
  /**
   * `labeled` (default): ícono + nombre debajo, sin tooltip (la etiqueta ya se ve).
   * `compact`: sólo ícono, más angosto; el nombre aparece en un tooltip al hover/foco.
   */
  variant?: KapiRailVariant;
  /** Textos fijos; `newTab` sale de la clave compartida `link`. `aria-label` gana sobre `navigation`. */
  labels?: KapiLabelsOverride<KapiRailLabels & KapiLinkLabels> | undefined;
};

/**
 * Rail de navegación (Nav A): ícono + nombre debajo. OPCIONAL en el shell.
 * Es presentacional: no conoce el router; la app pasa `activeId` y `onSelect`.
 * En móvil se convierte en barra inferior (shell.css).
 */
export const KapiRail = <Id extends string = string>({
  items,
  activeId,
  onSelect,
  brand,
  footer,
  variant = "labeled",
  "aria-label": ariaLabel,
  labels,
  className,
  ...rest
}: KapiRailProps<Id>) => {
  const tx = useLabels("rail", DEFAULT_RAIL_LABELS, labels);
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  const compact = variant === "compact";
  const withTip = railShowsTooltip(variant);
  const zones = splitRailEntries(items);
  // La píldora deslizante vive en la zona que scrollea (mide con su scroll); los ítems fijos activos
  // pintan su fondo con CSS. En compact el ítem vive dentro de un wrapper.
  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active: activeId ?? null,
    deps: [items, variant],
    // Sólo busca en la zona que scrollea: si el activo es fijo no lo encuentra y el hook oculta la píldora.
    findActive: (zone) => zone.querySelector<HTMLElement>('.kapi-rail__item[aria-current="page"]')
  });

  // La misma zona scrollea y aloja la píldora: un solo nodo, dos refs. Los bordes avisan que hay más con el
  // fade compartido (`kapi-fade-*`). Scrollea en vertical, salvo en la barra inferior móvil (horizontal).
  const axis = useMediaQuery(SHELL_MOBILE_QUERY) ? "x" : "y";
  const { ref: scrollRef, edges } = useScrollEdges<HTMLDivElement>({ axis });
  const setScroll = useCallback(
    (el: HTMLDivElement | null) => {
      containerRef.current = el;
      scrollRef.current = el;
    },
    [containerRef, scrollRef]
  );

  const renderItem = ({
    id,
    label,
    icon,
    href,
    external,
    newTab,
    badge,
    badgeTone,
    badgeLabel
  }: KapiRailItem<Id>) => {
    const active = activeId === id;
    const current = active ? "page" : undefined;
    const notice = navBadgeA11yText(badge, badgeLabel);
    const fullLabel = notice === null ? label : `${label} ${notice}`;
    // En compact no hay texto visible: el nombre accesible (con el aviso) va en aria-label.
    const name = compact ? fullLabel : undefined;
    const bubble = (
      <KapiNavBadge
        value={badge}
        tone={badgeTone}
        label={badgeLabel}
        placement="corner"
        announce={!compact}
      />
    );
    const node =
      href !== undefined ? (
        <a
          key={withTip ? undefined : id}
          className={railItemClasses({ active, link: true })}
          href={href}
          rel="noopener noreferrer"
          target={newTab ? "_blank" : undefined}
          aria-current={current}
          aria-label={name}
        >
          {icon}
          {!compact && label}
          {bubble}
          {external && <ExternalLink className="kapi-rail__ext" size={12} aria-hidden="true" />}
          {newTab && <span className="kapi-rail__sr">{link.newTab}</span>}
        </a>
      ) : (
        <button
          key={withTip ? undefined : id}
          type="button"
          className={railItemClasses({ active })}
          onClick={() => onSelect?.(id)}
          aria-current={current}
          aria-label={name}
        >
          {icon}
          {!compact && label}
          {bubble}
        </button>
      );
    return withTip ? (
      <KapiTooltip key={id} label={fullLabel}>
        {node}
      </KapiTooltip>
    ) : (
      node
    );
  };

  const renderEntries = (entries: KapiRailEntry<Id>[]) =>
    entries.map((entry, i) =>
      isRailSeparator(entry) ? (
        <div
          key={entry.id ?? `sep-${i}`}
          className="kapi-rail__sep"
          role="separator"
          aria-orientation="horizontal"
        />
      ) : (
        renderItem(entry)
      )
    );

  return (
    <nav
      {...rest}
      className={joinClasses(railClasses({ variant }), className)}
      aria-label={ariaLabel ?? tx.navigation}
    >
      {brand !== undefined && <div className="kapi-rail__brand">{brand}</div>}
      {zones.start.length > 0 && <div className="kapi-rail__start">{renderEntries(zones.start)}</div>}
      <div
        ref={setScroll}
        className={`kapi-rail__scroll kapi-fade-${axis}`}
        data-edge-start={edges.start ? "" : undefined}
        data-edge-end={edges.end ? "" : undefined}
      >
        <span ref={indicatorRef} className="kapi-rail__indicator" aria-hidden="true" />
        {renderEntries(zones.scroll)}
      </div>
      {zones.end.length > 0 && <div className="kapi-rail__end">{renderEntries(zones.end)}</div>}
      {footer}
    </nav>
  );
};
