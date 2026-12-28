import {
  Fragment,
  useCallback,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref
} from "react";
import { ExternalLink, MoreHorizontal } from "lucide-react";
import { SHELL_MOBILE_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import { useBottomBarInset } from "../../hooks/useBottomBarInset";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { KapiMenuButton } from "../overlays/KapiMenuButton";
import type { KapiMenuItem } from "../overlays/KapiContextMenu";
import { KapiTooltip } from "../overlays/KapiTooltip";
import { KapiNavBadge } from "../navigation/KapiNavBadge";
import { navBadgeA11yText } from "../navigation/navBadgeLogic";
import { renderNavLink } from "../navigation/navLink";
import {
  isRailSeparator,
  RAIL_BOTTOM_BAR_MAX,
  railClasses,
  railItemClasses,
  railOverflowState,
  railShowsTooltip,
  splitRailEntries,
  splitRailOverflow,
  type KapiRailEntry,
  type KapiRailItem,
  type KapiRailPinned,
  type KapiRailSeparator,
  type KapiRailZone,
  type KapiRailVariant
} from "./railLogic";
import { useRailOverflow } from "./useRailOverflow";
import { RailVariantContext } from "./railContext";
import "./KapiRail.css";
import { joinClasses } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { RAIL_SLOTS } from "./railSlots";
import { assignRef } from "../inputs/fieldLogic";
import { useLabels } from "../locale/KapiLocaleProvider";
import { DEFAULT_LINK_LABELS, type KapiLinkLabels } from "../locale/linkLabels";
import type { KapiLabelsOverride } from "../labelsLogic";

export type { KapiRailEntry, KapiRailItem, KapiRailPinned, KapiRailSeparator, KapiRailVariant, KapiRailZone };

export type KapiRailLabels = {
  /** Nombre accesible del `<nav>` (sin `aria-label`). */
  navigation: string;
  /** Texto del ítem que, en la barra inferior del celular, guarda los destinos que no entran. */
  more: string;
  /** Se suma al nombre accesible del «Más» cuando el destino activo quedó guardado adentro. */
  moreCurrent: string;
  /** Texto del disparador de cuenta (`KapiRailAccount`). */
  account: string;
};

export const DEFAULT_RAIL_LABELS: KapiRailLabels = {
  navigation: "Navegación principal",
  more: "Más",
  moreCurrent: "sección actual",
  account: "Cuenta"
};

/** Cómo lleva el rail el color del sistema: nada, una franja en el borde o el fondo entero en tono. */
export type KapiRailAccent = "none" | "stripe" | "tonal";

/** Atributos nativos (`id`, `style`, `data-*`…) van al `<nav>`. `Id` se infiere de `items`. */
/** Partes de `KapiRail` que acepta `classNames`: `root`, `brand`, `start`, `scroll`, `indicator`, `item`, `label`, `separator` y `end`. */
export type KapiRailClassNames = KapiClassNames<"rail">;

export type KapiRailProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLElement>,
  "children" | "onSelect"
> & {
  /**
   * Ítems del rail. Intercala `{ separator: true }` para dibujar un divisor entre grupos. Con `pinned: "start"`
   * o `"end"` el ítem queda fijo arriba o abajo; el resto va en la zona del medio, la única que scrollea
   * (en vertical) y la única que, en la barra inferior del celular, esconde en «Más» lo que no entra.
   */
  items: readonly KapiRailEntry<Id>[];
  /**
   * Clases por parte: `classNames={{ item: "mi-item", indicator: "mi-pildora" }}`. Se suman a las propias.
   * `root` es el `<nav>` (lo mismo que `className`). Cada parte además lleva `data-slot="rail-<parte>"`;
   * el ítem activo se alcanza con `[data-slot="rail-item"][aria-current="page"]`.
   */
  classNames?: KapiRailClassNames | undefined;
  /** id del ítem activo (controlado por la app: derívalo de tu router). */
  activeId?: NoInfer<Id> | undefined;
  /** Se llama con el `id` del ítem clickeado (la app navega y actualiza `activeId`). */
  onSelect?: ((id: Id) => void) | undefined;
  /** Marca arriba del rail (logo / inicial). Siempre fija. */
  brand?: ReactNode;
  /**
   * Zona inferior (cuenta, tema…). Se pega al fondo del rail y siempre queda fija. Para la cuenta, usa
   * `KapiRailAccount` (sigue la variante del rail) junto a tu `KapiAccountMenu`. En la barra inferior del
   * celular sólo se ve si trae algo para tocar: un texto (la versión del sistema) le quitaría lugar a los ítems.
   */
  footer?: ReactNode;
  /**
   * `labeled` (default): ícono + nombre debajo, sin tooltip (la etiqueta ya se ve).
   * `compact`: sólo ícono, más angosto; el nombre aparece en un tooltip al hover/foco.
   */
  variant?: KapiRailVariant | undefined;
  /**
   * El color del sistema en el rail, para reconocer de un vistazo en qué sistema estás cuando el marco no
   * tiene barra superior (si la tiene, va en el `accent` de `KapiAppBar`: con uno alcanza). `"stripe"`
   * dibuja una franja en el borde de inicio, y arriba en la barra inferior del celular
   * (`--kapi-rail-accent-size`, 3px); `"tonal"` tiñe el fondo (`--kapi-primary-soft`) y el ítem activo pasa
   * al color de la tarjeta. Salen del `accent` de la raíz; se ajustan con `--kapi-rail-accent` y
   * `--kapi-rail-tonal-bg`. `"none"` deja el rail neutro.
   * @default "none"
   */
  accent?: KapiRailAccent | undefined;
  /**
   * Cuántos ítems de la zona del medio muestra, como máximo, la barra inferior del celular; el resto va
   * al «Más». La guía de las barras inferiores es de 3 a 5 destinos: con más, cada pestaña queda tan
   * angosta que la etiqueta se corta. Con `bottomBarMax + 1` ítems o menos van todos (un «Más» que guarde
   * uno solo no ayuda). El ítem activo siempre se ve: si quedaba en el menú, toma el último lugar. Una
   * etiqueta nunca se parte: si las de los ítems a la vista no entran enteras en una línea, se muestran
   * menos. En escritorio no cambia nada.
   * @default 4
   */
  bottomBarMax?: number | undefined;
  /** Textos fijos; `newTab` sale de la clave compartida `link`. `aria-label` gana sobre `navigation`. */
  labels?: KapiLabelsOverride<KapiRailLabels & KapiLinkLabels> | undefined;
  /** Ref al `<nav>`. */
  ref?: Ref<HTMLElement> | undefined;
};

/**
 * Rail de navegación (Nav A): ícono + nombre debajo. OPCIONAL en el shell.
 * Es presentacional: no conoce el router; la app pasa `activeId` y `onSelect`.
 * En móvil se convierte en barra inferior (shell.css): muestra hasta `bottomBarMax` ítems del medio (los
 * que entran, con el activo siempre a la vista) y manda el resto a un ítem «Más» que abre un menú hacia
 * arriba. Los ítems fijos y el footer no se tocan.
 */
export const KapiRail = <Id extends string = string>({
  items,
  activeId,
  onSelect,
  brand,
  footer,
  variant = "labeled",
  accent = "none",
  bottomBarMax = RAIL_BOTTOM_BAR_MAX,
  "aria-label": ariaLabel,
  labels,
  className,
  classNames,
  ref,
  ...rest
}: KapiRailProps<Id>) => {
  const tx = useLabels("rail", DEFAULT_RAIL_LABELS, labels);
  const link = useLabels("link", DEFAULT_LINK_LABELS, labels);
  const compact = variant === "compact";
  const withTip = railShowsTooltip(variant);
  const zones = splitRailEntries(items);
  const mobile = useMediaQuery(SHELL_MOBILE_QUERY);
  // Como barra inferior, publica su alto para que menús, popovers y el FAB se ubiquen por encima.
  const [navEl, setNavEl] = useState<HTMLElement | null>(null);
  useBottomBarInset(navEl, mobile);
  const setNav = useCallback(
    (el: HTMLElement | null) => {
      setNavEl(el);
      assignRef(ref, el);
    },
    [ref]
  );

  // La misma zona scrollea (en vertical), aloja la píldora y se mide para el «Más»: un solo nodo, tres refs.
  // Los bordes avisan que hay más con el fade compartido (`kapi-fade-y`). En la barra inferior móvil no
  // scrollea: lo que no entra va al «Más».
  const { ref: scrollRef, edges } = useScrollEdges<HTMLDivElement>({ axis: "y" });
  const scrollEntries = zones.scroll;
  const scrollItems = scrollEntries.filter((entry): entry is KapiRailItem<Id> => !isRailSeparator(entry));
  const itemCount = scrollItems.length;
  // Ids de lo que está dibujado ahora, en el orden del DOM: el hook mide cada ítem por su id.
  const shownIds = useRef<readonly string[]>([]);
  const fit = useRailOverflow(scrollRef, {
    enabled: mobile,
    ids: scrollItems.map((item) => item.id),
    shownIds,
    activeId: scrollItems.some((item) => item.id === activeId) ? activeId : undefined,
    separators: scrollEntries.length - itemCount,
    max: bottomBarMax
  });
  const { shown, hidden } = splitRailOverflow(scrollEntries, fit ?? itemCount, activeId);
  shownIds.current = shown
    .filter((entry) => !isRailSeparator(entry))
    .map((entry) => (entry as KapiRailItem<Id>).id);
  const more = railOverflowState(hidden, activeId);

  // La píldora deslizante vive en la zona del medio (mide con su scroll); los ítems fijos activos
  // pintan su fondo con CSS. En compact el ítem vive dentro de un wrapper.
  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active: activeId ?? null,
    deps: [items, variant, hidden.length],
    // Sólo busca en la zona del medio: si el activo es fijo no lo encuentra y el hook oculta la píldora. Si
    // el activo quedó escondido, la píldora va al «Más».
    findActive: (zone) =>
      zone.querySelector<HTMLElement>('.kapi-rail__item[aria-current="page"], .kapi-rail__more--on')
  });
  const setScroll = useCallback(
    (el: HTMLDivElement | null) => {
      containerRef.current = el;
      scrollRef.current = el;
    },
    [containerRef, scrollRef]
  );

  const renderItem = ({
    id,
    label: fullText,
    shortLabel,
    icon,
    href,
    render,
    external,
    newTab,
    badge,
    badgeTone,
    badgeLabel
  }: KapiRailItem<Id>) => {
    // On the phone bar the short label is THE label (visible and spoken); elsewhere, the full one.
    const label = mobile && shortLabel !== undefined ? shortLabel : fullText;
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
    const content = (
      <>
        {icon}
        {!compact && <span {...slot(RAIL_SLOTS, "label", classNames)}>{label}</span>}
        {bubble}
        {(href !== undefined || render !== undefined) && external && (
          <ExternalLink className="kapi-rail__ext" size={12} aria-hidden="true" />
        )}
        {(href !== undefined || render !== undefined) && newTab && (
          <span className="kapi-rail__sr">{link.newTab}</span>
        )}
      </>
    );
    // `render` y `href` son los dos caminos de un enlace (ver `navLinkLogic`): un `<a>` nativo que recarga la
    // página, o el elemento del consumidor, que navega con su router. Sin ninguno de los dos, un botón.
    const linkSlot = slot(RAIL_SLOTS, "item", classNames, railItemClasses({ active, link: true }));
    const node =
      href !== undefined || render !== undefined ? (
        renderNavLink({
          render,
          href,
          newTab,
          active,
          className: linkSlot.className ?? "",
          extra: { "aria-label": name, "data-slot": linkSlot["data-slot"] },
          children: content
        })
      ) : (
        <button
          type="button"
          {...slot(RAIL_SLOTS, "item", classNames, railItemClasses({ active }))}
          onClick={() => onSelect?.(id)}
          aria-current={current}
          aria-label={name}
        >
          {content}
        </button>
      );
    return withTip ? (
      <KapiTooltip key={id} label={fullLabel}>
        {node}
      </KapiTooltip>
    ) : (
      <Fragment key={id}>{node}</Fragment>
    );
  };

  const renderEntries = (entries: readonly KapiRailEntry<Id>[]) =>
    entries.map((entry, i) =>
      isRailSeparator(entry) ? (
        <div
          key={entry.id ?? `sep-${i}`}
          {...slot(RAIL_SLOTS, "separator", classNames)}
          role="separator"
          aria-orientation="horizontal"
        />
      ) : (
        renderItem(entry)
      )
    );

  // Ítems escondidos → menú del «Más». Los enlaces navegan como lo haría el `<a>`; el activo se marca. El aviso
  // de un escondido se escribe en su etiqueta: el menú no dibuja la burbuja.
  // Cada uno repite su ícono de la barra (a tamaño de menú): sin él, el menú era el único lugar donde
  // el ítem perdía su ícono.
  const moreItems: KapiMenuItem[] = hidden.map(
    ({ id, label, icon, href, render, newTab, badge, badgeLabel }) => {
      const notice = navBadgeA11yText(badge, badgeLabel);
      return {
        label: notice === null ? label : `${label} ${notice}`,
        ...(icon !== undefined && icon !== null && icon !== false
          ? {
              icon: (
                <span className="kapi-rail__more-icon" aria-hidden="true">
                  {icon}
                </span>
              )
            }
          : {}),
        current: activeId === id,
        // Un `href` nativo es un `<a>` de verdad también acá (clic del medio, «abrir en pestaña nueva»): antes
        // era un `window.location.assign` que ignoraba los modificadores. No llama a `onSelect`, como en la barra.
        ...(render !== undefined
          ? { render }
          : href !== undefined
            ? { href, ...(newTab ? { target: "_blank" as const } : {}) }
            : {}),
        onClick: () => {
          if (href === undefined && render === undefined) onSelect?.(id);
        }
      };
    }
  );

  return (
    <nav
      {...rest}
      ref={setNav}
      {...slot(RAIL_SLOTS, "root", classNames, railClasses({ variant }), className)}
      {...(accent === "none" ? {} : { "data-accent": accent })}
      aria-label={ariaLabel ?? tx.navigation}
    >
      {brand !== undefined && <div {...slot(RAIL_SLOTS, "brand", classNames)}>{brand}</div>}
      {zones.start.length > 0 && (
        <div {...slot(RAIL_SLOTS, "start", classNames)}>{renderEntries(zones.start)}</div>
      )}
      <div
        ref={setScroll}
        {...slot(RAIL_SLOTS, "scroll", classNames, !mobile && "kapi-fade-y")}
        data-edge-start={!mobile && edges.start ? "" : undefined}
        data-edge-end={!mobile && edges.end ? "" : undefined}
      >
        <span ref={indicatorRef} {...slot(RAIL_SLOTS, "indicator", classNames)} aria-hidden="true" />
        {renderEntries(shown)}
        {hidden.length > 0 && (
          <KapiMenuButton
            className={joinClasses("kapi-rail__more", more.current && "kapi-rail__more--on")} // envoltorio de KapiMenuButton: sin data-slot todavía (ver slotCoverage.test.ts)
            variant="ghost"
            drop="up"
            icon={<MoreHorizontal size={21} strokeWidth={1.8} />}
            // El nombre accesible SIEMPRE empieza con el texto visible («Más»), así cumple el
            // «Label in Name» de WCAG 2.5.3 y el comando de voz «Más» sigue funcionando. En
            // compact hace falta igual porque no hay texto visible. Y cuando el activo quedó
            // guardado adentro, se dice cuál: sin esto, «estás acá» lo dice sólo una clase CSS
            // (`--on` mueve la píldora) y un lector de pantalla no se enteraría.
            {...(compact || more.current
              ? {
                  "aria-label": more.current
                    ? `${tx.more} · ${tx.moreCurrent}: ${more.current.label}`
                    : tx.more
                }
              : {})}
            label={
              <>
                {!compact && <span {...slot(RAIL_SLOTS, "label", classNames)}>{tx.more}</span>}
                {more.notice && (
                  // Un punto, no el contador de uno solo de los escondidos: el detalle está en el menú.
                  <KapiNavBadge value="dot" tone={more.notice.badgeTone} placement="corner" />
                )}
              </>
            }
            items={moreItems}
          />
        )}
      </div>
      {zones.end.length > 0 && <div {...slot(RAIL_SLOTS, "end", classNames)}>{renderEntries(zones.end)}</div>}
      {footer !== undefined && (
        <div {...slot(RAIL_SLOTS, "footer", classNames)}>
          <RailVariantContext.Provider value={variant}>{footer}</RailVariantContext.Provider>
        </div>
      )}
    </nav>
  );
};
