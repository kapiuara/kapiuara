import type { HTMLAttributes, ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { KapiuaraTooltip } from "../overlays/KapiuaraTooltip";
import { KapiuaraNavBadge } from "../navigation/KapiuaraNavBadge";
import { navBadgeA11yText } from "../navigation/navBadgeLogic";
import {
  isRailSeparator,
  railClasses,
  railItemClasses,
  railShowsTooltip,
  splitRailEntries,
  type KapiuaraRailEntry,
  type KapiuaraRailItem,
  type KapiuaraRailPinned,
  type KapiuaraRailSeparator,
  type KapiuaraRailZone,
  type KapiuaraRailVariant
} from "./railLogic";
import "./KapiuaraRail.css";
import { joinClasses } from "../rootProps";
import { useLabels } from "../locale/KapiuaraLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiuaraLinkLabels } from "../locale/linkLabels";
import type { KapiuaraLabelsOverride } from "../labelsLogic";

export type {
  KapiuaraRailEntry,
  KapiuaraRailItem,
  KapiuaraRailPinned,
  KapiuaraRailSeparator,
  KapiuaraRailVariant,
  KapiuaraRailZone
};

export type KapiuaraRailLabels = {
  /** Nombre accesible del `<nav>` (sin `aria-label`). */
  navigation: string;
};

export const DEFAULT_RAIL_LABELS: KapiuaraRailLabels = { navigation: "Navegación principal" };

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<nav>`. `Id` se infiere de `items`. */
export type KapiuaraRailProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "onSelect"
> & {
  /**
   * Ítems del rail. Intercala `{ separator: true }` para dibujar un divisor entre grupos. Con `pinned: "start"`
   * o `"end"` el ítem queda fijo arriba o abajo; el resto va en la zona del medio, la única que scrollea.
   */
  items: KapiuaraRailEntry<Id>[];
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
  variant?: KapiuaraRailVariant;
  /** Textos fijos; `newTab` sale de la clave compartida `link`. `aria-label` gana sobre `navigation`. */
  labels?: KapiuaraLabelsOverride<KapiuaraRailLabels & KapiuaraLinkLabels> | undefined;
};

/**
 * Rail de navegación (Nav A): ícono + nombre debajo. OPCIONAL en el shell.
 * Es presentacional: no conoce el router; la app pasa `activeId` y `onSelect`.
 * En móvil se convierte en barra inferior (shell.css).
 */
export const KapiuaraRail = <Id extends string = string>({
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
}: KapiuaraRailProps<Id>) => {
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
    findActive: (zone) => zone.querySelector<HTMLElement>('.kapiuara-rail__item[aria-current="page"]')
  });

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
  }: KapiuaraRailItem<Id>) => {
    const active = activeId === id;
    const current = active ? "page" : undefined;
    const notice = navBadgeA11yText(badge, badgeLabel);
    const fullLabel = notice === null ? label : `${label} ${notice}`;
    // En compact no hay texto visible: el nombre accesible (con el aviso) va en aria-label.
    const name = compact ? fullLabel : undefined;
    const bubble = (
      <KapiuaraNavBadge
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
          {external && <ExternalLink className="kapiuara-rail__ext" size={12} aria-hidden="true" />}
          {newTab && <span className="kapiuara-rail__sr">{link.newTab}</span>}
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
      <KapiuaraTooltip key={id} label={fullLabel}>
        {node}
      </KapiuaraTooltip>
    ) : (
      node
    );
  };

  const renderEntries = (entries: KapiuaraRailEntry<Id>[]) =>
    entries.map((entry, i) =>
      isRailSeparator(entry) ? (
        <div
          key={entry.id ?? `sep-${i}`}
          className="kapiuara-rail__sep"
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
      {brand !== undefined && <div className="kapiuara-rail__brand">{brand}</div>}
      {zones.start.length > 0 && <div className="kapiuara-rail__start">{renderEntries(zones.start)}</div>}
      <div ref={containerRef} className="kapiuara-rail__scroll">
        <span ref={indicatorRef} className="kapiuara-rail__indicator" aria-hidden="true" />
        {renderEntries(zones.scroll)}
      </div>
      {zones.end.length > 0 && <div className="kapiuara-rail__end">{renderEntries(zones.end)}</div>}
      {footer}
    </nav>
  );
};
