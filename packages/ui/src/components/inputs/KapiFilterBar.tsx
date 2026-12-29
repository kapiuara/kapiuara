import {
  Children,
  cloneElement,
  createContext,
  Fragment,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import "./KapiFilterBar.css";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { FILTER_BAR_SLOTS } from "./filterBarSlots";
import {
  filterBarChildActive,
  filterBarGridColumns,
  filterBarGridVisible,
  filterBarGroupWidth,
  filterBarOverflow,
  filterBarLeadRest,
  filterBarPhoneActions,
  filterBarPlan,
  filterBarPriority,
  filterBarSettle,
  type FilterBarColumns,
  type FilterBarLatch
} from "./filterBarLogic";
import { activeElementOf, computedStyleOf, docOf } from "../../hooks/ownerDocument";
import { focusableWithin } from "../../hooks/focusLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { OverflowActions, flattenActions } from "../overlays/OverflowActions";
import { layoutSizeOf } from "../../hooks/layoutSize";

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

/**
 * How the bar lays out its filters. `"row"`: one row by priority, the filters that do not fit go
 * behind «Más filtros» (measured). `"grid"`: every filter in view, in columns of the same width.
 */
export type KapiFilterBarLayout = "row" | "grid";

export type KapiFilterBarProps = Omit<HTMLAttributes<HTMLDivElement>, "role"> & {
  /**
   * The filters in view, in priority order. The ones that do not fit beside the search (at its
   * minimum width), the pinned filters and the actions move behind «Más filtros» instead of wrapping
   * into a second row; on a phone they all go behind the toggle. A filter with a value (its element,
   * or one inside it up to three levels, has a set `value` or `checked`) takes a slot in view before
   * an empty one, so a restored filter is never hidden behind the toggle; the row keeps the given order.
   * Filters that must travel together (the two dates of a range) go inside a `KapiFilterBarGroup`.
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
   * menu, so the bar keeps one row. Pass each action as its own button: the bar already gathers
   * the ones that do not fit. A `KapiMenuButton` here is a usage error (a menu inside the ⋯ menu):
   * inside the ⋯ its items are drawn loose, under its label, and in development it warns.
   */
  actions?: ReactNode;
  /** How many filters are set: shown on the toggle, and shows the clear button when above zero. */
  activeCount?: number | undefined;
  /**
   * Clears every filter. Without it there is no clear button. The button goes away with the last
   * filter, and its focus moves to the first filter in view that takes it, or to the toggle that keeps
   * them; an app that moves the focus itself here keeps its choice.
   */
  onClear?: (() => void) | undefined;
  /**
   * `"row"`: search, filters and actions share one row, every control ending on the same line (a
   * label goes above its control); the filters that do not fit go behind «Más filtros». `"grid"`:
   * the search and the actions on the top row, and below the filters in columns of the same width
   * (`--kapi-filterbar-col`, 14rem minimum: as many as fit), each control at the full width of its
   * cell; with two rows of filters or fewer every one is in view, and the ones past the second row
   * go behind «Más filtros», which closes the grid with clear, after the last filter, and opens them
   * (and `more`) in the same columns. Both follow `minOverflow`. On a phone both are one column at
   * full width, behind «Filtros» except `pinned`.
   * @default "row"
   */
  layout?: KapiFilterBarLayout | undefined;
  /**
   * Mínimo de filtros que «Más filtros» puede guardar. Si los que no entran (sumados a los de `more`,
   * que abren el mismo panel) son menos, quedan todos a la vista —la fila baja a un segundo renglón,
   * la grilla suma un renglón— y el botón no se dibuja por ellos. Un `KapiFilterBarGroup` cuenta los
   * filtros que lleva. Con `1` se guarda todo lo que no entra.
   * @default 3
   */
  minOverflow?: number | undefined;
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
/* Las clases por parte de la barra, para `KapiFilterBarGroup` (su parte `group` es de la barra). */
const FilterBarClassNames = createContext<KapiFilterBarClassNames | undefined>(undefined);

/** Renglones de filtros que la grilla deja a la vista antes de guardar el resto en «Más filtros». */
const FILTER_BAR_GRID_ROWS = 2;

const TOGGLE_ESTIMATE = 128;
/** Mínimo de la búsqueda en la fila justa, en rem: el `flex-basis` de `.kapi-filterbar--tight` en el CSS. */
const FILTER_BAR_TIGHT_SEARCH_REM = 8;

const widthOf = (el: Element | null | undefined) => (el ? layoutSizeOf(el).width : 0);
/** Lo que desborda el texto cortado con «…» dentro de `el` (todas sus cajas cortadas): 0 si nada se corta. */
const overflowOf = (el: Element): number => {
  const cut: Element[] = [];
  const cuts: { group: number; cut: number }[] = [];
  el.querySelectorAll("*").forEach((child) => {
    if (child.clientWidth > 0 && computedStyleOf(child).textOverflow === "ellipsis") {
      const over = child.scrollWidth - child.clientWidth;
      if (over <= 0) return;
      // `querySelectorAll` va en orden de documento: el contenedor cortado ya está en la lista.
      const outer = cut.findIndex((c) => c.contains(child));
      cuts.push({ group: outer === -1 ? cut.length : outer, cut: over });
      if (outer === -1) cut.push(child);
    }
  });
  return filterBarOverflow(cuts);
};
/**
 * Los filtros, con los fragmentos abiertos: `<>{sede}{estado}</>` son dos filtros, no uno. Un fragmento
 * contado como un solo filtro se medía como una caja con dos chips y la fila justa entraba y salía.
 * Cada hijo de un fragmento lleva la clave del fragmento delante, así dos fragmentos no repiten claves.
 * Una cadena vacía no es un filtro: React no la pinta, pero `Children.toArray` la conserva (sólo saca
 * `null`, `undefined` y booleanos), y `{(a || b) && <Boton />}` con textos vacíos dejaba una celda vacía.
 */
const filterItems = (nodes: ReactNode, prefix = ""): ReactNode[] =>
  Children.toArray(nodes).flatMap((child) => {
    if (child === "") return [];
    if (!isValidElement(child)) return [child];
    const key = `${prefix}${String(child.key)}`;
    if (child.type === Fragment) {
      return filterItems((child.props as { children?: ReactNode }).children, `${key}/`);
    }
    return prefix ? [cloneElement(child, { key })] : [child];
  });
const gapOf = (el: Element) => parseFloat(computedStyleOf(el).columnGap) || 0;
/** Columnas de una grilla ya resuelta (`246px 246px 246px`): 0 sin layout. */
const gridColumnsOf = (el: Element) =>
  (computedStyleOf(el).gridTemplateColumns || "").split(/\s+/).filter((t) => /^[\d.]+px$/.test(t)).length;
/**
 * Columnas que abarca una celda (el rango de fechas y los grupos, dos): 1 si no dice. `grid-column:
 * span 2` se resuelve en el INICIO (`grid-column-start: span 2`, con el fin en `auto`): se miran los dos.
 */
const spanOf = (el: Element) => {
  const style = computedStyleOf(el);
  const span = /span\s+(\d+)/.exec(`${style.gridColumnStart || ""} ${style.gridColumnEnd || ""}`);
  return span ? Number(span[1]) : 1;
};

/**
 * Keeps in the bar the focus of a clear button that went away: the first filter in view that takes it,
 * then the toggle that keeps the others, then the search and whatever else takes the focus, and the
 * bar itself if nothing does. `folded`: a phone keeps the filters behind the toggle, closed.
 */
const keepFocus = (root: HTMLElement, folded: boolean) => {
  const active = activeElementOf(root);
  // Someone has it already (the app, in its `onClear`): it stays there.
  if (active && active !== docOf(root)?.body) return;
  const within = (part: string) =>
    [...root.querySelectorAll(`.kapi-filterbar__${part}`)].flatMap((el) => focusableWithin(el));
  const toggle = root.querySelector<HTMLElement>(".kapi-filterbar__toggle");
  // In the row the toggle is always there; with nothing to open, the sheet hides it.
  const opens = folded || !root.classList.contains("kapi-filterbar--no-more");
  const candidates = [
    // Another clear button that is still there: the one in the panel, when the row had its own.
    ...within("clear"),
    ...within("pinned"),
    ...(folded ? [] : within("primary")),
    ...(toggle && opens ? [toggle] : []),
    ...within("search"),
    ...within("main").filter((el) => el !== toggle && (!folded || !el.closest(".kapi-filterbar__primary")))
  ];
  // One that the sheet hides does not take the focus, and the next one is tried.
  for (const el of candidates) {
    el.focus();
    if (activeElementOf(root) === el) return;
  }
  const own = root.hasAttribute("tabindex");
  if (!own) {
    root.setAttribute("tabindex", "-1");
    root.addEventListener("blur", () => root.removeAttribute("tabindex"), { once: true });
  }
  root.focus();
};

export type KapiFilterBarGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "role"> & {
  /** Los filtros que van juntos, en orden (las dos fechas de un rango, un valor y su unidad). */
  children?: ReactNode;
  /** Ref al `<div>` del grupo. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Filtros de `KapiFilterBar` que no se separan: la barra los trata como UNA caja, así que entran
 * juntos en la fila o pasan juntos a «Más filtros», y nunca se parten en dos renglones. Para
 * `minOverflow` cuenta los filtros que lleva. Va como hijo directo de la barra (`children`, `pinned`
 * o `more`); `aria-label` nombra al grupo (`role="group"`). Acepta `className`, `style` e `id`.
 */
export function KapiFilterBarGroup({ children, className, ref, ...rest }: KapiFilterBarGroupProps) {
  const classNames = useContext(FilterBarClassNames);
  return (
    <div ref={ref} {...rest} role="group" {...slot(FILTER_BAR_SLOTS, "group", classNames, className)}>
      {children}
    </div>
  );
}

/** Cuántos filtros lleva una caja de la barra: los de un `KapiFilterBarGroup`, o uno. */
const unitSize = (node: ReactNode): number =>
  isValidElement(node) && node.type === KapiFilterBarGroup
    ? Math.max(1, Children.toArray((node.props as { children?: ReactNode }).children).length)
    : 1;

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
  layout = "row",
  minOverflow = 3,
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
  const items = filterItems(children);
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
  // Cuántos filtros lleva cada caja (un grupo lleva los suyos) y cuántos guarda ya `more`: «Más
  // filtros» no se dibuja para guardar menos de `minOverflow`.
  const sizesRef = useRef<number[]>([]);
  sizesRef.current = items.map(unitSize);
  const moreCount = hasMore
    ? filterItems(more).reduce<number>((total, item) => total + unitSize(item), 0)
    : 0;

  /* ---- Cuántos filtros entran en la fila: se mide antes del paint y con cada cambio de tamaño ---- */
  const rootRef = useRef<HTMLDivElement | null>(null);
  const refs = useMergedRefs<HTMLDivElement>(rootRef, ref);
  const foldedRef = useRef(false);
  foldedRef.current = phone && !open;
  // The clear button goes away when it is used, and the focus with it. The cleanup of its ref runs
  // while it still has it, and the bar is only looked at in a microtask: by then this commit, the
  // measure of the row that follows it and the effects of the app are done.
  const clearRef = useCallback((button: HTMLButtonElement | null) => {
    if (!button) return;
    return () => {
      if (activeElementOf(button) !== button) return;
      queueMicrotask(() => {
        if (rootRef.current) keepFocus(rootRef.current, foldedRef.current);
      });
    };
  }, []);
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
  const searchMinRef = useRef(0);
  // Con la fila justa, el ancho (px) de todo lo que va en la fila además de la búsqueda y el filtro
  // activo, con sus separaciones (`--kapi-filterbar-lead-rest`): el CSS acota el filtro a lo que queda
  // y su valor se corta con «…» en vez de bajar las acciones de renglón.
  const [leadRest, setLeadRest] = useState<number | null>(null);
  // Los que no entran son menos de `minOverflow`: quedan todos y la fila se parte en renglones.
  const [wrap, setWrap] = useState(false);
  // Grilla: columnas que abarca cada filtro (por posición), lo último medido y lo medido con cada cantidad
  // de columnas (el rango ocupa dos sólo si la grilla las tiene). Como los anchos de la fila, los de los
  // filtros guardados se recuerdan.
  const itemSpans = useRef<number[]>([]);
  const spansByColumns = useRef(new Map<number, number[]>());
  const columnsRef = useRef<FilterBarColumns | null>(null);
  // Índice original de cada filtro guardado que el panel de la grilla tiene dibujado.
  const overflowIndexes = useRef<number[]>([]);
  // Índice original de cada filtro dibujado en la fila, en el orden del DOM.
  const rowIndexes = useRef<number[]>([]);
  // Lo decidido para el ancho de ahora: una medición que alterna entre la fila holgada y la justa
  // queda fija en la que entra en vez de alternar en cada render (ver `filterBarSettle`).
  const latchRef = useRef<FilterBarLatch | null>(null);
  const grid = layout === "grid";
  const measure = useCallback(() => {
    const root = rootRef.current;
    const n = lastCount.current;
    if (grid) {
      // Grilla: todos a la vista mientras entren en dos renglones; se cuentan celdas, no anchos.
      const cells = root?.querySelector<HTMLElement>(":scope > .kapi-filterbar__grid");
      // Celular: una columna detrás de «Filtros»; no se reparte.
      if (!cells || phone) {
        setVisible(n);
        return;
      }
      const measured = gridColumnsOf(cells);
      const spans = spansByColumns.current.get(measured) ?? [];
      spansByColumns.current.set(measured, spans);
      const read = (part: string, indexes: readonly number[], floor: boolean) =>
        cells
          .querySelectorAll(`:scope > .kapi-filterbar__${part} > .kapi-filterbar__item`)
          .forEach((el, i) => {
            const at = indexes[i];
            if (at === undefined) return;
            // En el panel, nunca menos que en la fila: una medida que baja al guardarlo lo devolvería a la fila.
            const span = Math.max(spanOf(el), floor ? (spans[at] ?? 1) : 1);
            itemSpans.current[at] = spans[at] = span;
          });
      read("primary", rowIndexes.current, false);
      read("more", overflowIndexes.current, true);
      // Un filtro que nunca se midió: se muestran todos una vez para medirlo.
      if (itemSpans.current.filter((span) => span !== undefined).length < n) {
        setVisible(n);
        return;
      }
      columnsRef.current = filterBarGridColumns(columnsRef.current, {
        width: cells.offsetWidth,
        columns: measured
      });
      const { columns } = columnsRef.current;
      const known = spansByColumns.current.get(columns) ?? [];
      const pinnedCells = cells.querySelector(":scope > .kapi-filterbar__pinned");
      setVisible(
        filterBarGridVisible({
          columns,
          pinned: pinnedCells ? Array.from(pinnedCells.children, spanOf) : [],
          items: itemSpans.current.slice(0, n).map((span, at) => known[at] ?? span),
          priority: priorityRef.current.slice(0, n),
          sizes: sizesRef.current,
          maxRows: FILTER_BAR_GRID_ROWS,
          minOverflow,
          extra: moreCount
        })
      );
      return;
    }
    const main = root?.querySelector<HTMLElement>(".kapi-filterbar__main");
    if (!root || !main) return;
    // La fila justa se lee del DOM, no de una ref escrita al renderizar: un render que no
    // llegó a confirmarse (Suspense, una transición) dejaba la ref en «justa» con la clase sin poner, y
    // la búsqueda se medía a su base suelta.
    const tightNow = root.classList.contains("kapi-filterbar--tight");
    // Celular: la etiqueta larga del botón no se ve y el toggle abre todos los filtros; no se reparte.
    const label = root.querySelector(".kapi-filterbar__label");
    if (label && computedStyleOf(label).display === "none") {
      setTight(false);
      setLeadRest(null);
      setWrap(false);
      setVisible(n);
      return;
    }
    const primary = main.querySelector(".kapi-filterbar__primary");
    primary?.querySelectorAll(":scope > .kapi-filterbar__item").forEach((el, i) => {
      const at = rowIndexes.current[i];
      if (at === undefined) return;
      // Con la fila justa el filtro puede estar acotado y su caja no es su ancho: se le suma lo que su
      // texto desborda (el valor cortado con «…»), así un cambio de fuente o de valor se sigue viendo.
      itemWidths.current[at] = widthOf(el) + (tightNow ? overflowOf(el) : 0);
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
    if (!tightNow) searchMinRef.current = basis;
    const searchMin = tightNow ? searchMinRef.current : basis;
    // Lo que la búsqueda puede ceder antes de que la fila se parta: hasta su mínimo de fila justa (con
    // la clase puesta, `basis` ya es ése).
    const rootFont = docOf(main)?.documentElement;
    const tightBasis = tightNow
      ? basis
      : FILTER_BAR_TIGHT_SEARCH_REM * ((rootFont && parseFloat(computedStyleOf(rootFont).fontSize)) || 16);
    const searchYield = search ? Math.max(0, searchMin - tightBasis) : 0;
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
    // En orden de prioridad: los activos piden su lugar primero.
    const order = priorityRef.current.slice(0, n);
    const plan = filterBarPlan({
      available,
      reserved,
      items: order.map((at) => itemWidths.current[at] ?? 0),
      sizes: order.map((at) => sizesRef.current[at] ?? 1),
      toggle: toggleWidth.current,
      toggleAlways: hasMore,
      gap: gapOf(main),
      itemGap: primary ? gapOf(primary) : 0,
      minOverflow,
      extra: moreCount,
      keep: leadActiveRef.current ? 1 : 0,
      searchYield
    });
    const settled = filterBarSettle(latchRef.current, available, {
      tight: plan.tight,
      visible: plan.visible
    });
    latchRef.current = settled.latch;
    const isTight = settled.layout.tight;
    setTight(isTight);
    setVisible(settled.layout.visible);
    // Partida en renglones sólo si lo decidido es mostrarlos todos sin que entren en uno.
    setWrap(plan.wrap && !isTight && settled.layout.visible === n);
    // Fila justa: sólo el filtro activo queda en la fila, con la búsqueda a su base justa (`basis` ya
    // es esa una vez puesta la clase; la primera pasada, sin ella, se corrige en la siguiente).
    const rest = isTight
      ? Math.ceil(
          filterBarLeadRest(
            {
              available,
              reserved: search ? reserved.slice(1) : reserved,
              items: [],
              toggle: toggleWidth.current,
              toggleAlways: hasMore,
              gap: gapOf(main),
              itemGap: 0
            },
            // Con todos a la vista (la búsqueda cedió para no partir la fila) el botón no se dibuja.
            hasMore || settled.layout.visible < n,
            search !== null
          )
        )
      : null;
    setLeadRest(rest);
  }, [hasMore, grid, phone, minOverflow, moreCount]);
  // Otro conjunto de filtros, o un filtro que se puso o se vació: se vuelven a medir todos. El ancho
  // recordado de uno escondido es el de su valor viejo (la sede «Sede Norte» que se limpió a «Todas»)
  // y dejaba la fila con menos filtros de los que entran hasta volver a montar la pantalla.
  if (lastCount.current !== items.length || lastActive.current !== activeKey) {
    lastCount.current = items.length;
    lastActive.current = activeKey;
    itemWidths.current = [];
    itemSpans.current = [];
    spansByColumns.current.clear();
    latchRef.current = null;
    setVisible(items.length);
    // Se mide de nuevo con la fila suelta: acotado, el filtro no muestra su ancho.
    setTight(false);
    setLeadRest(null);
    setWrap(false);
  }
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const main = rootRef.current?.querySelector(".kapi-filterbar__main");
    if (!main || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(main);
    // En la grilla la fila de arriba puede no dibujarse (sin búsqueda ni acciones): las columnas
    // cambian con el ancho de la barra.
    if (grid && rootRef.current) ro.observe(rootRef.current);
    // Una tabla que acopla sus herramientas (`.kapi-filterbar__tools`) las monta después: la fila no
    // cambia de ancho, pero el lugar que quedaba para los filtros sí.
    const tools = main.querySelector(".kapi-filterbar__tools");
    if (tools) ro.observe(tools);
    // Un filtro cuyo texto cambia sin que cambie la fila (la etiqueta de un chip que llega después de
    // sus opciones: «…» → «Creada») tampoco la entera: se mide de nuevo, sin olvidar lo decidido (la
    // medida devuelve lo mismo si nada cambió, y no vuelve a renderizar).
    const mo = typeof MutationObserver === "undefined" ? null : new MutationObserver(() => measure());
    mo?.observe(main, { childList: true, characterData: true, subtree: true });
    // Una fuente que termina de cargar cambia el ancho de los filtros y los botones sin cambiar el de
    // la fila, así que el observer no se entera: se olvidan los anchos recordados y se mide de nuevo.
    const fonts = docOf(main)?.fonts;
    let live = true;
    const onFonts = () => {
      if (!live) return;
      itemWidths.current = [];
      latchRef.current = null;
      measure();
    };
    fonts?.ready.then(onFonts, () => {});
    fonts?.addEventListener?.("loadingdone", onFonts);
    return () => {
      live = false;
      ro.disconnect();
      mo?.disconnect();
      fonts?.removeEventListener?.("loadingdone", onFonts);
    };
  }, [measure, grid]);
  // En el celular la grilla es una columna detrás de «Filtros»: no guarda nada aparte.
  const inView = grid && phone ? items.length : Math.min(visible, items.length);
  const shown = new Set(priority.slice(0, inView));
  // La fila y el panel conservan el orden dado; la prioridad sólo decide quién queda a la vista.
  const rowIdx = items.map((_, i) => i).filter((i) => shown.has(i));
  rowIndexes.current = rowIdx;
  const inRow = rowIdx.map((i) => items[i]);
  const overflowIdx = items.map((_, i) => i).filter((i) => !shown.has(i));
  overflowIndexes.current = overflowIdx;
  const overflow = overflowIdx.map((i) => items[i]);
  const hasOverflow = overflow.length > 0;
  const hasPanel = hasMore || hasOverflow;

  /* Explicit names: on a phone both buttons collapse to their icon and the CSS hides their text
     (`display: none`, a clip, `font-size: 0`); a browser can drop hidden text from the name. */
  const toggleBase = phone ? tx.filters : tx.more;
  const toggleName = activeCount > 0 ? `${toggleBase} (${activeCount})` : toggleBase;
  const toggleFor = (controls: string | undefined) => (
    <button
      type="button"
      aria-label={toggleName}
      aria-expanded={open}
      aria-controls={controls}
      onClick={() => setOpen((v) => !v)}
      {...slot(FILTER_BAR_SLOTS, "toggle", classNames, "kapi-btn kapi-btn--outline kapi-btn--sm")}
    >
      <SlidersHorizontal size={15} aria-hidden="true" />
      <span {...slot(FILTER_BAR_SLOTS, "label", classNames)}>{tx.more}</span>
      <span {...slot(FILTER_BAR_SLOTS, "labelShort", classNames)}>{tx.filters}</span>
      {activeCount > 0 && <span {...slot(FILTER_BAR_SLOTS, "count", classNames)}>{activeCount}</span>}
    </button>
  );
  const clearButton = onClear !== undefined && activeCount > 0 && (
    <button
      ref={clearRef}
      type="button"
      onClick={onClear}
      aria-label={tx.clear}
      {...slot(FILTER_BAR_SLOTS, "clear", classNames, "kapi-btn kapi-btn--ghost kapi-btn--sm")}
    >
      <X size={15} aria-hidden="true" />
      {tx.clear}
    </button>
  );
  const actionZone =
    phoneActions === null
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
        );

  const provide = (bar: ReactNode) => (
    <InsideFilterBar.Provider value={true}>
      <FilterBarClassNames.Provider value={classNames}>{bar}</FilterBarClassNames.Provider>
    </InsideFilterBar.Provider>
  );

  if (grid) {
    // Grilla: arriba la búsqueda y las acciones (cada una en su zona); abajo los filtros del mismo
    // ancho, todos a la vista mientras entren en dos renglones, y al final «Más filtros» y «Limpiar»,
    // que cierran los filtros. En el celular «Filtros» va junto a la búsqueda y abre los filtros
    // abajo, en una columna.
    const hasPinned = pinned != null && pinned !== false;
    const showItems = hasPrimary && (!phone || open);
    // «Más filtros» sólo con qué abrir: `more`, o los filtros que pasan del segundo renglón.
    const showToggle = phone ? hasMore || hasPrimary : hasPanel;
    const showMore = hasPanel && open;
    const gridEnd = !phone && (showToggle || clearButton);
    // La grilla existe aunque quede vacía (celular, cerrada, sin fijos): es lo que abre el botón.
    const hasGrid = hasPinned || showItems || showMore || gridEnd || showToggle;
    const toggleButton = toggleFor(moreId);
    return provide(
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
            "kapi-filterbar--grid",
            open && "is-open",
            search == null && "kapi-filterbar--no-search"
          ]
            .filter(Boolean)
            .join(" ")
        )}
      >
        <div {...slot(FILTER_BAR_SLOTS, "main", classNames)}>
          {search != null && <div {...slot(FILTER_BAR_SLOTS, "search", classNames)}>{search}</div>}
          {phone && showToggle && toggleButton}
          {phone && clearButton}
          <div {...slot(FILTER_BAR_SLOTS, "tools", classNames)} />
          {actionZone}
        </div>
        {hasGrid && (
          <div id={moreId} {...slot(FILTER_BAR_SLOTS, "grid", classNames, "kapi-filters")}>
            {hasPinned && <div {...slot(FILTER_BAR_SLOTS, "pinned", classNames)}>{pinned}</div>}
            {showItems && inRow.length > 0 && (
              <div {...slot(FILTER_BAR_SLOTS, "primary", classNames)}>
                {inRow.map((child, i) => (
                  <div key={rowIdx[i]} {...slot(FILTER_BAR_SLOTS, "item", classNames)}>
                    {child}
                  </div>
                ))}
              </div>
            )}
            {/* The filters past the second row and `more` open in the same panel, as cells of the grid. */}
            {showMore && (
              <div {...slot(FILTER_BAR_SLOTS, "more", classNames)}>
                {overflow.map((child, i) => (
                  <div key={overflowIdx[i]} {...slot(FILTER_BAR_SLOTS, "item", classNames)}>
                    {child}
                  </div>
                ))}
                {more}
              </div>
            )}
            {gridEnd && (
              <div {...slot(FILTER_BAR_SLOTS, "gridEnd", classNames)}>
                {showToggle && toggleButton}
                {clearButton}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return provide(
    <div
      ref={refs}
      role="group"
      aria-label={tx.region}
      {...rest}
      style={
        leadRest === null
          ? rest.style
          : ({ ...rest.style, "--kapi-filterbar-lead-rest": `${leadRest}px` } as CSSProperties)
      }
      {...slot(
        FILTER_BAR_SLOTS,
        "root",
        classNames,
        [
          className,
          open && "is-open",
          search == null && "kapi-filterbar--no-search",
          !hasPanel && "kapi-filterbar--no-more",
          tight && "kapi-filterbar--tight",
          wrap && "kapi-filterbar--wrap"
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
        {(hasMore || hasPrimary) && toggleFor(hasPanel ? moreId : undefined)}
        {clearButton}
        {/* Donde una `KapiTable` justo debajo acopla sus herramientas (columnas, exportar): vacío
            no ocupa lugar (`:empty`), así la fila es la misma sin tabla. */}
        <div {...slot(FILTER_BAR_SLOTS, "tools", classNames)} />
        {actionZone}
      </div>
      {/* The filters that do not fit and `more` open in the same panel. */}
      {hasPanel && open && (
        <div id={moreId} {...slot(FILTER_BAR_SLOTS, "more", classNames, "kapi-filters")}>
          {overflow}
          {more}
        </div>
      )}
    </div>
  );
}
