import { Fragment, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CSSProperties } from "react";
import "./contentShrink.css";
import "./KapiTabs.css";
import "../layout/KapiVisible.css";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref
} from "react";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import { useSlidingIndicator } from "../../hooks/useSlidingIndicator";
import { formatCount } from "../../hooks/numberFormatLogic";
import { nextTabId, tabClasses, tabId, tabPanelId } from "./tabsLogic";
import { splitTabsOverflow } from "./tabsOverflowLogic";
import { useElementSize } from "../../hooks/useElementSize";
import { computedStyleOf, docOf } from "../../hooks/ownerDocument";
import { KapiMenuButton } from "../overlays/KapiMenuButton";
import type { KapiMenuItem } from "../overlays/KapiContextMenu";
import { useLabels } from "../locale/KapiLocaleProvider";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useControllableState } from "../../hooks/useControllableState";
import { useDuplicateValueWarning, useMutedControlWarning } from "../inputs/misuseWarnings";
import { logicalKeyOf } from "../../hooks/directionLogic";
import { useKapiFormatLocale } from "../locale/KapiLocaleProvider";
import { renderSlot, type KapiRender } from "../renderSlot";
import { slot } from "../slotsLogic";
import { joinClasses } from "../rootProps";
import { TABS_SLOTS } from "./tabsSlots";
import type { KapiClassNames } from "../slotCatalog";
import type { KapiSize } from "../scaleLogic";
import { layoutSizeOf } from "../../hooks/layoutSize";

/** Pestaña de `KapiTabs`. `Id` acota los ids (p. ej. una unión de literales). */
export type KapiTabItem<Id extends string = string> = {
  /** Id único de la pestaña (es el `value` cuando está activa). */
  id: Id;
  /** Texto visible de la pestaña. */
  label: ReactNode;
  /** Ícono (lucide-react) antes del label. */
  icon?: ReactNode | undefined;
  /** Contador en una píldora tras el label (p. ej. documentos adjuntos); `0` también se muestra. Se
   * formatea con los separadores de miles del locale de formato (`KapiLocaleProvider`); con el
   * default (`es`) agrupa desde cinco cifras (`14760` → «14.760»; `4760` queda «4760»). */
  count?: number | undefined;
  /** Pestaña no elegible: se ve atenuada y el teclado la saltea. */
  disabled?: boolean | undefined;
  /**
   * El elemento que dibuja la pestaña: el `<Link>` de tu router, para pestañas que son rutas y navegan
   * sin recargar la página. Conserva `role="tab"`, `aria-selected`, el id y el roving tabindex (no se
   * negocian); las clases se unen, los estilos se funden y los handlers corren los dos (primero el tuyo).
   * Con `value` (controlado) el clic NO llama a `onChange`: el enlace navega solo y la ruta decide la
   * pestaña activa. Las flechas sí lo llaman (no hay clic que navegue): ahí navega tú. Apagada, va por
   * `aria-disabled` y el clic se frena.
   *
   *   { id: "altas", label: "Altas", render: <Link to="/altas" /> }
   */
  render?: KapiRender | undefined;
};

/** Textos fijos de `KapiTabs`. */
export type KapiTabsLabels = {
  /** Botón del menú con las pestañas que no entran (`overflow="menu"`). */
  more: string;
  /** Botón del borde inicial con `overflow="scroll"`: scrollea una página hacia atrás. */
  previous: string;
  /** Botón del borde final con `overflow="scroll"`: scrollea una página hacia adelante. */
  next: string;
};

export const DEFAULT_TABS_LABELS: KapiTabsLabels = {
  more: "Más",
  previous: "Pestañas anteriores",
  next: "Pestañas siguientes"
};

/**
 * Qué hacer con las pestañas que no entran en el ancho: `scroll` (la tira scrollea de costado, con
 * un botón de chevrón en cada borde que tiene más) o `menu` (las que no entran pasan a un botón «Más»
 * al final).
 */
export type KapiTabsOverflow = "scroll" | "menu";

/** Escala de las pestañas: un paso de la escala compartida (los mismos valores que `KapiSegmentedSize`). */
export type KapiTabsSize = KapiSize;

/** Partes de `KapiTabs` que acepta `classNames`. */
export type KapiTabsClassNames = KapiClassNames<"tabs">;

/**
 * Atributos nativos (`id`, `style`, `aria-label`, `data-*`…) van al `role="tablist"`. `Id` se infiere de
 * `items` (o del `onChange`), sin escribir el argumento de tipo.
 */
export type KapiTabsProps<Id extends string = string> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onChange" | "role" | "defaultValue"
> & {
  /** Clases por parte: `classNames={{ root: "mio" }}`. Se suman a las propias, no las reemplazan. */
  classNames?: KapiTabsClassNames | undefined;
  /** Ref al `<div>` raíz de las pestañas. */
  ref?: Ref<HTMLDivElement> | undefined;
  /** Pestañas, en orden; cada una con `id`, `label` e `icon` opcional (mismo nombre que en `KapiSegmented`/`KapiFilterChips`). */
  items?: readonly KapiTabItem<Id>[] | undefined;
  /** Id de la pestaña activa; con él, las pestañas son controladas. */
  value?: NoInfer<Id> | undefined;
  /** Valor inicial sin controlar (sin `value`): las pestañas guardan la elegida. Sin ninguno de los dos arranca en la primera. */
  defaultValue?: NoInfer<Id> | undefined;
  /** Se llama con el `id` de la pestaña elegida (click o flechas). */
  onChange?: ((id: Id) => void) | undefined;
  /**
   * Base de ids para vincular cada tab con su `KapiTabPanel` (misma `idBase`). Con ella, cada tab
   * lleva `aria-controls`; sin ella, los tabs igual tienen id estable pero no apuntan a paneles
   * (el consumidor que pinta el contenido por su cuenta no queda con referencias rotas).
   */
  idBase?: string | undefined;
  /** Deshabilita las pestañas enteras (cada una también acepta `disabled`). */
  disabled?: boolean | undefined;
  /** Escala: `xs` · `sm` · `md` · `lg` · `xl`. @default "md" */
  size?: KapiTabsSize | undefined;
  /**
   * Las pestañas que no entran bajan de renglón en vez de scrollear de costado: todas a la vista,
   * para pocas pestañas de nombre largo en una columna angosta.
   */
  wrap?: boolean | undefined;
  /**
   * Pestañas que no entran en el ancho: `menu` muestra las que entran y pasa las demás a un botón «Más»
   * al final, fuera del `tablist`; si la activa queda en el menú ocupa el lugar de la última visible (la
   * activa siempre está en la fila), las flechas recorren las visibles y «Más», y elegir un ítem del menú
   * la activa (`onChange`; con pestañas-enlace controladas, navega ahí, como con las flechas) y deja el
   * foco en ella. Se vuelve a medir al cambiar el ancho y al cargar las fuentes. `scroll` las deja en una
   * tira que scrollea de costado, con un botón de chevrón en cada borde que tiene más pestañas. Con
   * `wrap` bajan de renglón y no hay menú. `className`, `ref` y los atributos nativos siguen yendo al
   * `tablist`.
   * @default "menu"
   */
  overflow?: KapiTabsOverflow | undefined;
  /** Textos fijos (`more`: el botón del menú de desborde; `previous`/`next`: los botones de los bordes con `scroll`). */
  labels?: KapiLabelsOverride<KapiTabsLabels> | undefined;
};

/** Ancho del botón «Más» mientras no se pudo medir. */
const MORE_ESTIMATE = 80;

/** Medidas de la fila con `overflow="menu"`: el ancho de cada pestaña y el espacio que hay. */
type TabsMetrics = { widths: Record<string, number>; available: number; more: number; gap: number };

const sameMetrics = (a: TabsMetrics | null, b: TabsMetrics): boolean =>
  a !== null &&
  a.available === b.available &&
  a.more === b.more &&
  a.gap === b.gap &&
  Object.keys(b.widths).length === Object.keys(a.widths).length &&
  Object.keys(b.widths).every((id) => a.widths[id] === b.widths[id]);

const NO_TABS: never[] = [];

/** Ancho natural de una pestaña: su caja más lo que desborda su texto si está cortado con «…». */
const naturalWidth = (tab: HTMLElement | null | undefined): number => {
  if (!tab) return 0;
  const label = tab.querySelector<HTMLElement>(".kapi-tablabel");
  const cut = label ? Math.max(0, label.scrollWidth - label.clientWidth) : 0;
  return layoutSizeOf(tab).width + cut;
};

/**
 * Margen (px) con que se revela la pestaña activa: el ancho de la pista de desborde
 * (`--kapi-scroll-fade`, 32px) más el gap de la tira, así el chevrón del borde no la tapa.
 */
const TAB_REVEAL_PADDING = 36;

/**
 * Pestañas segmentadas (controladas con `value` o sin controlar con `defaultValue`), con navegación por teclado (activación automática).
 * Para el vínculo tab ↔ panel del patrón WAI-ARIA, pasar `idBase` y renderizar `KapiTabPanel`.
 */
export function KapiTabs<Id extends string = string>({
  items,
  value: valueProp,
  defaultValue,
  onChange,
  className,
  classNames,
  idBase,
  disabled = false,
  size = "md",
  wrap = false,
  overflow = "menu",
  labels,
  onKeyDown: onKeyDownProp,
  ref,
  ...rest
}: KapiTabsProps<Id>) {
  const formatLocale = useKapiFormatLocale();
  const tx = useLabels("tabs", DEFAULT_TABS_LABELS, labels);
  // `wrap` gana: baja de renglón y no desborda, así que no hay menú.
  const menuMode = overflow === "menu" && !wrap;
  const tabs = items ?? NO_TABS;
  const autoBase = useId();
  const base = idBase ?? autoBase;
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const [value, setValue] = useControllableState<Id | undefined>(
    valueProp,
    () => defaultValue ?? tabs[0]?.id,
    onChange as ((id: Id | undefined) => void) | undefined
  );

  // Avisos de desarrollo: dos tabs con el mismo `id` quedan las dos marcadas, y un `value` sin
  // `onChange` deja las tabs mudas.
  const tabIds = useMemo(() => tabs.map((t) => t.id), [tabs]);
  useDuplicateValueWarning("KapiTabs", tabIds);
  useMutedControlWarning("KapiTabs", {
    controlled: valueProp !== undefined,
    hasOnChange: Boolean(onChange),
    disabled
  });

  // Desborde a menú: las medidas viven en estado y el reparto se deriva en el render, así un cambio
  // de `value` ya dibuja la activa en la fila (y el indicador la mide ahí) sin esperar a medir. El
  // reparto es una función pura de (ancho de la barra, ancho natural de cada pestaña, ancho del botón,
  // activa): ninguna medida depende de qué pestañas quedaron en la fila.
  const bar = useElementSize<HTMLDivElement>();
  const barRef = useRef<HTMLDivElement | null>(null);
  const setBar = useMergedRefs(barRef, bar.ref);
  const [metrics, setMetrics] = useState<TabsMetrics | null>(null);
  // Una fuente que termina de cargar cambia el ancho de las pestañas sin cambiar el de la barra (el
  // observer no se entera): se vuelve a medir (el efecto, más abajo).
  const [fontsTick, setFontsTick] = useState(0);
  const split =
    menuMode && metrics
      ? splitTabsOverflow({
          items: tabs.map((t) => ({ id: t.id, width: metrics.widths[t.id] ?? 0 })),
          available: metrics.available,
          more: metrics.more,
          gap: metrics.gap,
          active: value
        })
      : null;
  const overflowIds = new Set<string>(split?.overflow ?? []);
  const rowIds = split ? split.visible : tabs.map((t) => t.id);
  const hasOverflow = overflowIds.size > 0;
  // La activa sola en la fila y más ancha que el lugar junto a «Más»: se corta con puntos suspensivos
  // (CSS) y el `title` conserva el nombre entero.
  const truncatedId =
    split && metrics && hasOverflow && split.visible.length === 1
      ? (metrics.widths[split.visible[0]!] ?? 0) > metrics.available - metrics.more - metrics.gap
        ? split.visible[0]
        : undefined
      : undefined;

  const { containerRef, indicatorRef } = useSlidingIndicator<HTMLDivElement>({
    active: value ?? null,
    deps: [tabs, rowIds.join("\u0000")],
    findActive: (tablist) => tablist.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
  });

  // Fade de bordes y "revelar la activa" con el mismo hook que KapiScrollArea. El tablist es a la vez
  // el contenedor del indicador y el scroller: un callback ref llena los dos refs (el indicador
  // sigue siendo el motor compartido, sin cambios). Con `overflow="menu"` la fila se reparte para
  // entrar y no scrollea, así que no hay bordes que seguir: el indicador a mitad de su transición o
  // una pestaña del menú medida fuera del flujo desbordaban la tira, los `data-edge-*` le cambiaban
  // la geometría y el desborde iba y venía en cada commit (React #185, 2.25.1).
  const { ref: scrollRef, edges, reveal, scrollByPage } = useScrollEdges<HTMLDivElement>({ axis: "x" });
  const setTablist = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node;
      scrollRef.current = menuMode ? null : node;
    },
    [containerRef, scrollRef, menuMode]
  );
  const tablistRef = useMergedRefs(setTablist, ref);

  // La pestaña activa siempre queda a la vista (clic, flechas o `value` externo; sólo al cambiar `value`, para no arrastrar de vuelta un scroll manual en cada render). La primera vez es
  // instantáneo (sin animar al montar); después anima, salvo movimiento reducido.
  // `mounted` guarda la activa del montaje: el modo estricto repite el efecto y sigue siendo la primera vez.
  const mounted = useRef<{ value: Id | undefined } | null>(null);
  const settledAt = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (menuMode) return;
    const el = containerRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    const first = !mounted.current || (settledAt.current !== null && mounted.current.value === value);
    if (el) reveal(el, { instant: first, padding: TAB_REVEAL_PADDING });
    mounted.current ??= { value };
    settledAt.current = first ? (containerRef.current?.scrollLeft ?? null) : null;
  }, [value, containerRef, reveal, menuMode]);
  // Si la fuente termina de cargar después de montar, los anchos de antes ya no valen. Con el menú se mide
  // otra vez; con scroll se repite lo revelado desde el inicio, para quedar igual que con la fuente lista.
  // Eso último, sólo mientras la tira siga donde la dejó el montaje: si la persona la movió o eligió otra
  // pestaña, no se toca.
  useEffect(() => {
    const fonts = docOf(menuMode ? barRef.current : containerRef.current)?.fonts;
    if (!fonts) return;
    let live = true;
    const revealAgain = () => {
      const list = containerRef.current;
      const el = list?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      if (!list || !el || settledAt.current === null) return;
      if (Math.abs(list.scrollLeft - settledAt.current) > 1) return;
      list.scrollLeft = 0;
      reveal(el, { instant: true, padding: TAB_REVEAL_PADDING });
      settledAt.current = list.scrollLeft;
    };
    const onFonts = () => {
      if (!live) return;
      if (menuMode) setFontsTick((n) => n + 1);
      else revealAgain();
    };
    fonts.ready?.then(onFonts, () => {});
    fonts.addEventListener?.("loadingdone", onFonts);
    return () => {
      live = false;
      fonts.removeEventListener?.("loadingdone", onFonts);
    };
  }, [containerRef, menuMode, reveal]);

  // Mide con `overflow="menu"`: el ancho de la barra lo actualiza `useElementSize` por
  // ResizeObserver (la barra ocupa el ancho del contenedor, no el de su contenido); pestañas, tamaño,
  // texto del botón o la activa (va en negrita) cambian los anchos. Cada pestaña se mide a su ancho
  // NATURAL, esté en la fila o en el menú: las del menú están fuera del flujo a `max-content`, y una
  // de la fila cortada con puntos suspensivos suma lo que su texto desborda. El botón se mide cuando
  // está y su último ancho se conserva cuando no (no depende del reparto). Sólo guarda si cambió algo.
  useLayoutEffect(() => {
    const list = containerRef.current;
    if (!menuMode || !list) return;
    const style = computedStyleOf(list);
    const inset =
      (parseFloat(style.paddingLeft) || 0) +
      (parseFloat(style.paddingRight) || 0) +
      (parseFloat(style.borderLeftWidth) || 0) +
      (parseFloat(style.borderRightWidth) || 0);
    const widths: Record<string, number> = {};
    for (const t of tabs) widths[t.id] = naturalWidth(refs.current[t.id]);
    const moreButton = barRef.current?.querySelector(".kapi-tabsmore");
    const measuredMore = moreButton ? layoutSizeOf(moreButton).width : 0;
    const gap = parseFloat(style.columnGap) || 0;
    const available = bar.width > 0 ? Math.max(1, bar.width - inset) : 0;
    setMetrics((prev) => {
      const next: TabsMetrics = {
        widths,
        available,
        more: measuredMore || prev?.more || MORE_ESTIMATE,
        gap
      };
      return sameMetrics(prev, next) ? prev : next;
    });
  }, [containerRef, menuMode, bar.width, tabs, value, size, hasOverflow, tx.more, fontsTick]);

  const isDisabled = (id: Id) => disabled || tabs.some((t) => t.id === id && t.disabled === true);
  // Roving tabindex: la activa; si no hay (o está deshabilitada), la primera elegible.
  // Con `overflow="menu"` sólo cuentan las visibles (las del menú no se enfocan).
  const rowTabs = split ? tabs.filter((t) => !overflowIds.has(t.id)) : tabs;
  const tabStop =
    value !== undefined && rowTabs.some((t) => t.id === value) && !isDisabled(value)
      ? value
      : rowTabs.find((t) => !isDisabled(t.id))?.id;

  const moreButton = () => barRef.current?.querySelector<HTMLButtonElement>(".kapi-tabsmore button") ?? null;
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDownProp?.(e);
    if (e.defaultPrevented || value === undefined) return;
    const key = logicalKeyOf(e);
    // Con el menú, «Más» es una parada más de las flechas, en el ciclo: después de la última visible y
    // antes de la primera.
    const enabledRow = (rowIds as Id[]).filter((id) => !isDisabled(id));
    if (
      hasOverflow &&
      ((key === "ArrowRight" && value === enabledRow[enabledRow.length - 1]) ||
        (key === "ArrowLeft" && value === enabledRow[0]))
    ) {
      e.preventDefault();
      moreButton()?.focus();
      return;
    }
    const next = nextTabId<Id>(rowIds as Id[], value, key, isDisabled);
    if (next === undefined) return;
    e.preventDefault();
    setValue(next);
    refs.current[next]?.focus();
  };
  // Desde «Más» las flechas vuelven a la fila: ← a la última visible, → a la primera (como una pestaña
  // más). Con el menú abierto las teclas son del menú.
  const onMoreKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const button = moreButton();
    if (e.defaultPrevented || e.target !== button || button?.getAttribute("aria-expanded") === "true") return;
    const key = logicalKeyOf(e);
    if (key !== "ArrowLeft" && key !== "ArrowRight") return;
    const enabledRow = (rowIds as Id[]).filter((id) => !isDisabled(id));
    const to = key === "ArrowLeft" ? enabledRow[enabledRow.length - 1] : enabledRow[0];
    if (to === undefined) return;
    e.preventDefault();
    setValue(to);
    refs.current[to]?.focus();
  };
  // Elegir un ítem del menú deja el foco en la pestaña que activó, ya en la fila, como un clic en una
  // pestaña (el menú, al cerrarse, lo devolvía a «Más»).
  const focusAfterMenu = useRef<Id | null>(null);
  useEffect(() => {
    const id = focusAfterMenu.current;
    if (id === null || id !== value || overflowIds.has(id)) return;
    focusAfterMenu.current = null;
    refs.current[id]?.focus();
  });

  // Las visibles en su orden (la activa traída del menú va al final) y después las del menú, que
  // quedan en el DOM fuera de la vista (inertes) para poder medirlas.
  const byId = new Map(tabs.map((t) => [t.id as string, t]));
  const ordered = split ? [...split.visible, ...split.overflow].map((id) => byId.get(id)!) : tabs;
  const menuItems: KapiMenuItem[] = tabs
    .filter((t) => overflowIds.has(t.id))
    .map((t) => ({
      id: t.id,
      label:
        t.count === undefined ? (
          t.label
        ) : (
          <>
            {t.label}{" "}
            <span {...slot(TABS_SLOTS, "count", classNames)}>{formatCount(t.count, formatLocale)}</span>
          </>
        ),
      ...(typeof t.label === "string"
        ? { textValue: t.count === undefined ? t.label : `${t.label} ${formatCount(t.count, formatLocale)}` }
        : {}),
      icon: t.icon,
      disabled: isDisabled(t.id),
      onClick: () => {
        focusAfterMenu.current = t.id;
        setValue(t.id);
      }
    }));

  const tablist = (
    <div
      {...rest}
      ref={tablistRef}
      {...slot(
        TABS_SLOTS,
        "root",
        classNames,
        "kapi-fade-x",
        `kapi-tabs--${size}`,
        wrap && "kapi-tabs--wrap",
        className
      )}
      data-edge-start={!menuMode && edges.start ? "" : undefined}
      data-edge-end={!menuMode && edges.end ? "" : undefined}
      role="tablist"
      aria-disabled={disabled || undefined}
      onKeyDown={onKeyDown}
    >
      <span ref={indicatorRef} {...slot(TABS_SLOTS, "indicator", classNames)} aria-hidden="true" />
      {ordered.map((t) => {
        const on = t.id === value;
        const hidden = overflowIds.has(t.id);
        const cut = t.id === truncatedId;
        const classes = hidden
          ? `${tabClasses(on)} kapi-tab--overflow`
          : cut
            ? `${tabClasses(on)} kapi-tab--cut`
            : tabClasses(on);
        const content = (
          <>
            {t.icon}
            {/* La pestaña sola que no entra lleva el texto en su caja, para cortarlo con «…». */}
            {cut ? <span className="kapi-tablabel">{t.label}</span> : t.label}
            {t.count !== undefined && (
              <>
                {/* El espacio separa label y número en el nombre accesible («Documentos 3»). */}{" "}
                <span {...slot(TABS_SLOTS, "count", classNames)}>{formatCount(t.count, formatLocale)}</span>
              </>
            )}
          </>
        );
        const setRef = (el: HTMLElement | null) => {
          refs.current[t.id] = el;
        };
        const attrs = {
          id: tabId(base, t.id),
          role: "tab",
          "aria-controls": idBase ? tabPanelId(idBase, t.id) : undefined,
          "aria-selected": on,
          tabIndex: t.id === tabStop ? 0 : -1,
          title: cut && typeof t.label === "string" ? t.label : undefined,
          inert: hidden || undefined
        };
        if (t.render !== undefined) {
          const apagada = isDisabled(t.id);
          // Un `<Link>` no tiene `disabled`: el estado apagado viaja por ARIA y el clic se frena.
          return (
            <Fragment key={t.id}>
              {renderSlot(
                t.render,
                {
                  className: classes,
                  // Con `value` (controlado) el clic es del enlace: navega solo y la ruta decide la pestaña, así
                  // un `onChange` que también navegue no duplica el viaje. Sin `value` la pestaña se guarda sola.
                  ...(valueProp === undefined ? { onClick: () => setValue(t.id) } : {})
                },
                {
                  ...attrs,
                  "aria-disabled": apagada || undefined,
                  ...(apagada ? { onClick: (e: unknown) => (e as Event).preventDefault() } : {}),
                  ref: setRef,
                  children: content
                },
                (props) => (
                  <a {...props} />
                )
              )}
            </Fragment>
          );
        }
        return (
          <button
            key={t.id}
            ref={setRef}
            type="button"
            {...attrs}
            disabled={isDisabled(t.id) || undefined}
            className={classes}
            onClick={() => setValue(t.id)}
          >
            {content}
          </button>
        );
      })}
    </div>
  );

  // `wrap` no desborda: la tira queda sola, como siempre.
  if (wrap && !menuMode) return tablist;
  if (!menuMode) {
    // Los bordes con más pestañas llevan un botón que scrollea una página hacia ese lado: el chevrón
    // era sólo un dibujo y con el mouse no había cómo llegar a las pestañas tapadas. Van fuera del
    // `tablist` (sólo admite pestañas) y fuera del orden de Tab: con el teclado las flechas ya
    // recorren todas las pestañas y revelan la activa. El `mousedown` no les pasa el foco.
    const edge = (side: "start" | "end") => (
      <button
        type="button"
        tabIndex={-1}
        aria-label={side === "start" ? tx.previous : tx.next}
        className={`kapi-tabsedge kapi-tabsedge--${side}`}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => scrollByPage(side === "start" ? -1 : 1)}
      >
        {side === "start" ? (
          <ChevronLeft size={16} aria-hidden="true" className="kapi-flip-rtl" />
        ) : (
          <ChevronRight size={16} aria-hidden="true" className="kapi-flip-rtl" />
        )}
      </button>
    );
    return (
      <div className="kapi-tabsscroll">
        {tablist}
        {edges.start && edge("start")}
        {edges.end && edge("end")}
      </div>
    );
  }
  return (
    <div ref={setBar} className="kapi-tabsbar" onKeyDown={onMoreKeyDown}>
      {tablist}
      {hasOverflow && (
        <KapiMenuButton
          className="kapi-tabsmore"
          label={tx.more}
          items={menuItems}
          variant="ghost"
          size={size}
          disabled={disabled}
        />
      )}
    </div>
  );
}

export type KapiTabPanelProps = {
  /** Misma base que el `idBase` del `KapiTabs` que lo controla. */
  idBase: string;
  /** Id de la pestaña dueña del panel. */
  tabId: string;
  /** Si es el panel de la pestaña activa. Los inactivos quedan `hidden`. */
  active: boolean;
  /** Mantener montado el contenido de los paneles inactivos (conserva su estado). */
  keepMounted?: boolean | undefined;
  /**
   * Imprimir este panel aunque no esté activo, encabezado por este título (en papel no hay pestañas
   * para hacer clic). El título sólo se ve al imprimir; el contenido queda montado como con
   * `keepMounted`. Para no imprimir la fila de pestañas, `<KapiVisible print="hide">`.
   */
  printTitle?: ReactNode;
  /**
   * El panel activo ocupa el alto que le deja su padre (una `KapiStack fill`) y lo pasa a su
   * contenido, así una `KapiCard fill` o una `KapiTable fill` de adentro scrollean en vez de estirar
   * la página. El padre tiene que tener alto. Default `false`.
   */
  fill?: boolean | undefined;
  /** Clase del panel (`role="tabpanel"`). */
  className?: string | undefined;
  /** Estilo del panel, al lado de `className`. */
  style?: CSSProperties | undefined;
  /** Contenido del panel. */
  children?: ReactNode;
  /** Ref al `<div role="tabpanel">`. */
  ref?: Ref<HTMLDivElement> | undefined;
};

/**
 * Panel de una pestaña (`role="tabpanel"`), nombrado por su tab vía `aria-labelledby` y enfocable
 * (`tabIndex=0`) para llegar al contenido con Tab. Los inactivos se renderizan `hidden` para que las
 * referencias `aria-controls` sigan siendo válidas.
 */
export function KapiTabPanel({
  idBase,
  tabId: owner,
  active,
  keepMounted = false,
  printTitle,
  fill = false,
  className,
  style,
  children,
  ref
}: KapiTabPanelProps) {
  const imprime = printTitle !== undefined && printTitle !== null && printTitle !== false;
  return (
    <div
      ref={ref}
      style={style}
      id={tabPanelId(idBase, owner)}
      role="tabpanel"
      aria-labelledby={tabId(idBase, owner)}
      tabIndex={0}
      hidden={!active}
      className={joinClasses(fill && "kapi-tabpanel--fill", imprime && "kapi-tabpanel--print", className)}
    >
      {imprime && <div className="kapi-printonly kapi-tabpanel__printtitle">{printTitle}</div>}
      {active || keepMounted || imprime ? children : null}
    </div>
  );
}
