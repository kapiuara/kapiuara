import {
  Children,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import "./KapiFilterBar.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { FILTER_BAR_SLOTS } from "./filterBarSlots";
import {
  filterBarChildActive,
  filterBarGroupWidth,
  filterBarPhoneActions,
  filterBarPriority,
  filterBarVisibleCount
} from "./filterBarLogic";
import { computedStyleOf } from "../../hooks/ownerDocument";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { OverflowActions, flattenActions } from "../overlays/OverflowActions";

export type KapiFilterBarLabels = {
  /** Accessible name of the group. */
  region: string;
  /** Toggle text when there are filters behind it. */
  more: string;
  /** Toggle text on a phone, where it opens every filter. */
  filters: string;
  clear: string;
  /** Name of the ⋯ button that holds the secondary actions on a phone. */
  moreActions: string;
};

export const DEFAULT_FILTER_BAR_LABELS: KapiFilterBarLabels = {
  region: "Filtros",
  more: "Más filtros",
  filters: "Filtros",
  clear: "Limpiar filtros",
  moreActions: "Más acciones"
};

/** Ancho de teléfono de la barra: el mismo corte que su CSS. */
export const FILTER_BAR_PHONE_QUERY = "(max-width: 575px)";

export type KapiFilterBarClassNames = KapiClassNames<"filterBar">;

export type KapiFilterBarProps = Omit<HTMLAttributes<HTMLDivElement>, "role"> & {
  /**
   * The filters in view, in priority order. The ones that do not fit beside the search (at its
   * minimum width), the pinned filters and the actions move behind «Más filtros» instead of wrapping
   * into a second row; on a phone they all go behind the toggle. A filter with a value (its element,
   * or one inside it up to three levels, has a set `value` or `checked`) takes a slot in view before
   * an empty one, so a restored filter is never hidden behind the toggle; the row keeps the given order.
   */
  children?: ReactNode;
  /** The search field: it leads the bar and stays in view at every width. */
  search?: ReactNode;
  /**
   * Required context filters (e.g. the career and the plan a listing needs before it can show
   * anything): they follow the search and stay in view at every width. On a phone they stay outside
   * the toggle, where `children` go, so the screen never asks for a choice whose control is hidden.
   */
  pinned?: ReactNode;
  /** Secondary filters: hidden until the toggle opens them, inside the same bar. */
  more?: ReactNode;
  /**
   * Actions of the screen (add, export…), at the end of the bar. On a phone the LAST one (put the
   * primary action last) stays in the row, as an icon when it has one, and the rest go behind a ⋯
   * menu, so the bar keeps one row.
   */
  actions?: ReactNode;
  /** How many filters are set: shown on the toggle, and shows the clear button when above zero. */
  activeCount?: number | undefined;
  /** Clears every filter. Without it there is no clear button. */
  onClear?: (() => void) | undefined;
  /** Start with the secondary filters open. @default false */
  defaultExpanded?: boolean | undefined;
  /** Texts (key `filterBar`). */
  labels?: KapiLabelsOverride<KapiFilterBarLabels> | undefined;
  /** Class per part. They add to the own ones. */
  classNames?: KapiFilterBarClassNames | undefined;
  /** Ref to the root `<div>`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/** Ancho del botón «Más filtros» mientras no se pudo medir (está oculto sin nada que abrir). */
/* ¿Hay una barra por encima? Una barra dentro de otra queda medida como un filtro más de la de
   afuera y se aplasta en una columna (la búsqueda arriba, las acciones abajo): en desarrollo avisa. */
const InsideFilterBar = createContext(false);

const TOGGLE_ESTIMATE = 128;

const widthOf = (el: Element | null | undefined) => (el ? el.getBoundingClientRect().width : 0);
const gapOf = (el: Element) => parseFloat(computedStyleOf(el).columnGap) || 0;

/**
 * The filters of a listing, in one surface: search first, the main filters in view, the rest behind
 * "Más filtros", then clear and the screen's actions. A loose row of fifteen chips reads as noise;
 * here the bar is a real container and the listing below starts at a fixed place.
 *
 * Priority on one row: the search keeps a minimum width and grows, the `pinned` filters follow,
 * clear and the actions stay at the end; the filters in view take what is left, in order, and the
 * ones that do not fit move behind «Más filtros» (measured, not wrapped).
 *
 * On a phone only the search, the `pinned` filters and the toggle stay in view: every other filter
 * opens below, in the bar.
 */
export function KapiFilterBar({
  children,
  search,
  pinned,
  more,
  actions,
  activeCount = 0,
  onClear,
  defaultExpanded = false,
  labels,
  classNames,
  className,
  ref,
  ...rest
}: KapiFilterBarProps) {
  const tx = useLabels("filterBar", DEFAULT_FILTER_BAR_LABELS, labels);
  const nested = useContext(InsideFilterBar);
  useEffect(() => {
    if (!nested || process.env.NODE_ENV === "production") return;
    console.warn(
      "KapiFilterBar: hay una barra dentro de otro KapiFilterBar. La de afuera la mide como un filtro " +
        "más y la aplasta en una columna. Usa una sola barra y pásale la búsqueda en `search`, los " +
        "filtros secundarios en `more` y los botones en `actions`."
    );
  }, [nested]);
  const [open, setOpen] = useState(defaultExpanded);
  const moreId = useId();
  const phone = useMediaQuery(FILTER_BAR_PHONE_QUERY);
  const phoneActions = phone ? filterBarPhoneActions(flattenActions(actions)) : null;
  const hasMore = more != null && more !== false;
  const items = Children.toArray(children);
  const hasPrimary = items.length > 0;
  // Un filtro con valor (p. ej. la sede que la app restauró) gana su lugar en la fila antes que uno
  // vacío: escondido en «Más filtros» el usuario sólo vería «Más filtros 1» sin saber cuál.
  const active = items.map((item) => filterBarChildActive(item));
  const priority = filterBarPriority(active);
  const priorityRef = useRef(priority);
  priorityRef.current = priority;
  // El primero en prioridad, si tiene valor, no se esconde nunca: sin lugar, la búsqueda cede.
  const leadActiveRef = useRef(false);
  leadActiveRef.current = priority[0] !== undefined && active[priority[0]] === true;
  const activeKey = active.join();

  /* ---- Cuántos filtros entran en la fila: se mide antes del paint y con cada cambio de tamaño ---- */
  const rootRef = useRef<HTMLDivElement | null>(null);
  const refs = useMergedRefs<HTMLDivElement>(rootRef, ref);
  const [visible, setVisible] = useState(items.length);
  // Anchos medidos de cada filtro (por posición) y del botón: los que pasaron a «Más filtros» ya no
  // están en la fila para medirlos, así que se recuerdan para saber cuándo vuelven a entrar.
  const itemWidths = useRef<number[]>([]);
  const toggleWidth = useRef(TOGGLE_ESTIMATE);
  const lastCount = useRef(items.length);
  const lastActive = useRef(activeKey);
  // Fila justa: el filtro activo no entra con la búsqueda a su mínimo, y la búsqueda cede su mínimo
  // (`kapi-filterbar--tight`). Su mínimo de siempre se recuerda: con la clase puesta su base es otra.
  const [tight, setTight] = useState(false);
  const tightRef = useRef(false);
  tightRef.current = tight;
  const searchMinRef = useRef(0);
  // Índice original de cada filtro dibujado en la fila, en el orden del DOM.
  const rowIndexes = useRef<number[]>([]);
  const measure = useCallback(() => {
    const root = rootRef.current;
    const main = root?.querySelector<HTMLElement>(".kapi-filterbar__main");
    if (!root || !main) return;
    const n = lastCount.current;
    // Celular: la etiqueta larga del botón no se ve y el toggle abre todos los filtros; no se reparte.
    const label = root.querySelector(".kapi-filterbar__label");
    if (label && computedStyleOf(label).display === "none") {
      setTight(false);
      setVisible(n);
      return;
    }
    const primary = main.querySelector(".kapi-filterbar__primary");
    primary?.querySelectorAll(":scope > .kapi-filterbar__item").forEach((el, i) => {
      const at = rowIndexes.current[i];
      if (at !== undefined) itemWidths.current[at] = widthOf(el);
    });
    // Un filtro que nunca se midió: se muestran todos una vez para medirlo.
    if (itemWidths.current.filter((w) => w !== undefined).length < n) {
      setVisible(n);
      return;
    }
    const toggle = main.querySelector(".kapi-filterbar__toggle");
    const tw = widthOf(toggle);
    if (tw > 0) toggleWidth.current = tw;
    const search = main.querySelector(".kapi-filterbar__search");
    // El mínimo de la búsqueda es su `flex-basis` (un largo absoluto, que el navegador resuelve a px;
    // `min-width` lleva un `min()` con % y no se lee como número). Sin estilos, su ancho actual.
    const basis = search ? parseFloat(computedStyleOf(search).flexBasis) || widthOf(search) : 0;
    if (!tightRef.current) searchMinRef.current = basis;
    const searchMin = tightRef.current ? searchMinRef.current : basis;
    // `pinned` no tiene caja en escritorio (`display: contents`, ver el CSS): se mide por sus hijos.
    const pinnedEl = main.querySelector(".kapi-filterbar__pinned");
    const pinnedWidth = pinnedEl
      ? filterBarGroupWidth(Array.from(pinnedEl.children, widthOf), gapOf(main))
      : undefined;
    const reserved = [
      ...(search ? [searchMin] : []),
      ...(pinnedWidth === undefined ? [] : [pinnedWidth]),
      ...[
        ".kapi-filterbar__clear",
        ".kapi-filterbar__tools",
        ".kapi-filterbar__actions",
        ".kapi-filterbar__lead",
        ".kapi-filterbar__overflow"
      ]
        .map((sel) => main.querySelector(sel))
        .filter((el): el is Element => el !== null)
        .map(widthOf)
    ];
    const pad = computedStyleOf(main);
    const available =
      widthOf(main) - (parseFloat(pad.paddingLeft) || 0) - (parseFloat(pad.paddingRight) || 0);
    if (reserved.length > 0 && search) reserved[0] = Math.min(reserved[0]!, available);
    const next = filterBarVisibleCount({
      available,
      reserved,
      // En orden de prioridad: los activos piden su lugar primero.
      items: priorityRef.current.slice(0, n).map((at) => itemWidths.current[at] ?? 0),
      toggle: toggleWidth.current,
      toggleAlways: hasMore,
      gap: gapOf(main),
      itemGap: primary ? gapOf(primary) : 0
    });
    const keep = leadActiveRef.current ? 1 : 0;
    setTight(next < keep);
    setVisible(Math.max(next, keep));
  }, [hasMore]);
  // Otro conjunto de filtros, o un filtro que se puso o se vació: se vuelven a medir todos. El ancho
  // recordado de uno escondido es el de su valor viejo (la sede «Sede Norte» que se limpió a «Todas»)
  // y dejaba la fila con menos filtros de los que entran hasta volver a montar la pantalla.
  if (lastCount.current !== items.length || lastActive.current !== activeKey) {
    lastCount.current = items.length;
    lastActive.current = activeKey;
    itemWidths.current = [];
    setVisible(items.length);
  }
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const main = rootRef.current?.querySelector(".kapi-filterbar__main");
    if (!main || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(main);
    // Una tabla que acopla sus herramientas (`.kapi-filterbar__tools`) las monta después: la fila no
    // cambia de ancho, pero el lugar que quedaba para los filtros sí.
    const tools = main.querySelector(".kapi-filterbar__tools");
    if (tools) ro.observe(tools);
    return () => ro.disconnect();
  }, [measure]);
  const shown = new Set(priority.slice(0, Math.min(visible, items.length)));
  // La fila y el panel conservan el orden dado; la prioridad sólo decide quién queda a la vista.
  const rowIdx = items.map((_, i) => i).filter((i) => shown.has(i));
  rowIndexes.current = rowIdx;
  const inRow = rowIdx.map((i) => items[i]);
  const overflow = items.filter((_, i) => !shown.has(i));
  const hasOverflow = overflow.length > 0;
  const hasPanel = hasMore || hasOverflow;

  return (
    <InsideFilterBar.Provider value={true}>
      <div
        ref={refs}
        role="group"
        aria-label={tx.region}
        {...rest}
        {...slot(
          FILTER_BAR_SLOTS,
          "root",
          classNames,
          [
            className,
            open && "is-open",
            !hasPanel && "kapi-filterbar--no-more",
            tight && "kapi-filterbar--tight"
          ]
            .filter(Boolean)
            .join(" ")
        )}
      >
        <div {...slot(FILTER_BAR_SLOTS, "main", classNames)}>
          {search != null && <div {...slot(FILTER_BAR_SLOTS, "search", classNames)}>{search}</div>}
          {pinned != null && pinned !== false && (
            <div {...slot(FILTER_BAR_SLOTS, "pinned", classNames, "kapi-filters")}>{pinned}</div>
          )}
          {inRow.length > 0 && (
            <div {...slot(FILTER_BAR_SLOTS, "primary", classNames, "kapi-filters")}>
              {inRow.map((child, i) => (
                <div key={rowIdx[i]} {...slot(FILTER_BAR_SLOTS, "item", classNames)}>
                  {child}
                </div>
              ))}
            </div>
          )}
          {(hasMore || hasPrimary) && (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={hasPanel ? moreId : undefined}
              onClick={() => setOpen((v) => !v)}
              {...slot(FILTER_BAR_SLOTS, "toggle", classNames, "kapi-btn kapi-btn--outline kapi-btn--sm")}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span {...slot(FILTER_BAR_SLOTS, "label", classNames)}>{tx.more}</span>
              <span {...slot(FILTER_BAR_SLOTS, "labelShort", classNames)}>{tx.filters}</span>
              {activeCount > 0 && <span {...slot(FILTER_BAR_SLOTS, "count", classNames)}>{activeCount}</span>}
            </button>
          )}
          {onClear !== undefined && activeCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              {...slot(FILTER_BAR_SLOTS, "clear", classNames, "kapi-btn kapi-btn--ghost kapi-btn--sm")}
            >
              <X size={15} aria-hidden="true" />
              {tx.clear}
            </button>
          )}
          {/* Donde una `KapiTable` justo debajo acopla sus herramientas (columnas, exportar): vacío
              no ocupa lugar (`:empty`), así la fila es la misma sin tabla. */}
          <div {...slot(FILTER_BAR_SLOTS, "tools", classNames)} />
          {phoneActions === null
            ? actions != null && <div {...slot(FILTER_BAR_SLOTS, "actions", classNames)}>{actions}</div>
            : phoneActions.lead !== null && (
                <>
                  <OverflowActions
                    items={phoneActions.overflow}
                    label={tx.moreActions}
                    slots={{
                      button: slot(FILTER_BAR_SLOTS, "overflow", classNames),
                      menu: slot(FILTER_BAR_SLOTS, "overflowMenu", classNames)
                    }}
                  />
                  <div {...slot(FILTER_BAR_SLOTS, "lead", classNames)}>{phoneActions.lead}</div>
                </>
              )}
        </div>
        {hasPanel && open && (
          <div id={moreId} {...slot(FILTER_BAR_SLOTS, "more", classNames, "kapi-filters")}>
            {overflow}
            {more}
          </div>
        )}
      </div>
    </InsideFilterBar.Provider>
  );
}
