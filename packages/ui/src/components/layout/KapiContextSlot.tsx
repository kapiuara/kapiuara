import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useContext
} from "react";
import { useControllableState } from "../../hooks/useControllableState";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import "../navigation/KapiContextPanel.css";
import "../navigation/navMini.css";
import "../navigation/paneltoggle.css";
import "../navigation/ctxSlot.css";
import { openOnZoneCross, shellZone } from "../../hooks/breakpointOpenLogic";
import {
  SHELL_MOBILE_QUERY,
  SHELL_NARROW_QUERY,
  matchesQuery,
  useMediaQuery
} from "../../hooks/useMediaQuery";
import { useHydrated } from "../../hooks/useHydrated";
import { useLabels } from "../locale/KapiLocaleProvider";
import {
  DEFAULT_CTXPANEL_MAX_WIDTH,
  DEFAULT_CTXPANEL_MIN_WIDTH,
  DEFAULT_CTXPANEL_WIDTH,
  clampCtxPanelWidth,
  ctxPanelWidthFromDrag,
  stepCtxPanelWidth
} from "../navigation/contextPanelLogic";
import {
  KapiPanelMiniContext,
  PanelLabelWrapContext,
  type KapiPanelMiniState
} from "../navigation/panelMini";
import { resolveGone, resolveMini, type KapiPanelCollapsedMode } from "../navigation/panelMiniLogic";
import type { KapiRootProps } from "../rootProps";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { CONTEXT_SLOT_SLOTS } from "./contextSlotSlots";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { directionOf, physicalSide } from "../../hooks/directionLogic";
import { useDismiss } from "../../hooks/useDismiss";
import { KapiPanelCollapseContext } from "./panelCollapse";

/**
 * Partes de `KapiContextSlot` que acepta `classNames` (`root`, `resize`, `inner`, `reopen`, `bar`,
 * `backdrop`, `panel`, `head`, `actions`, `tools`, `body`, `footer`).
 */
export type KapiContextSlotClassNames = KapiClassNames<"contextSlot">;

/** `className`/`style`/`id` van al contenedor del panel (`.kapi-ctxslot`), no al backdrop móvil. */
/** Rango de arrastre con nombre de un `KapiContextSlot resizable`. */
export type KapiContextSlotResizeRange = "normal" | "wide";

const RESIZE_RANGES: Readonly<Record<KapiContextSlotResizeRange, { min: number; max: number }>> = {
  normal: { min: DEFAULT_CTXPANEL_MIN_WIDTH, max: DEFAULT_CTXPANEL_MAX_WIDTH },
  wide: { min: 300, max: 560 }
};

export type KapiContextSlotProps = KapiRootProps<HTMLDivElement> & {
  /** Título del panel (cabecera). */
  title: ReactNode;
  /** Acciones extra en la cabecera, a la izquierda del botón de plegar. */
  actions?: ReactNode;
  /** Contenido del panel (usa KapiPanelItem, KapiPanelSection…). */
  children?: ReactNode;
  /**
   * Fila fija debajo de la cabecera (un `KapiPanelSearch`, un selector): no se va al scrollear la lista.
   * Pasarla parte el panel como `footer`: sólo el cuerpo scrollea.
   */
  tools?: ReactNode;
  /**
   * Pie fijo del panel (la versión, una salida, «Cerrar sesión»). Pasarlo, aunque sea `null`, parte el
   * panel en cabecera fija, cuerpo y pie fijo: sólo el cuerpo (`children`) scrollea, y desvanece el
   * borde que tiene más contenido (como `KapiScrollArea`). Sin él, el panel entero scrollea con la
   * cabecera pegada arriba, como siempre.
   */
  footer?: ReactNode;
  /**
   * Los `KapiPanelItem` del panel pasan un texto largo a dos líneas en vez de recortarlo (el `wrap` de
   * cada ítem, que un ítem puede seguir apagando con `wrap={false}`). @default false
   */
  wrapLabels?: boolean | undefined;
  /** Estado controlado. Si se omite, el slot maneja su propio estado. */
  open?: boolean | undefined;
  /** Estado inicial no controlado. Por defecto: abierto en desktop, cerrado en móvil. */
  defaultOpen?: boolean | undefined;
  /** Se llama con el estado nuevo al plegar o desplegar. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** Lado del contenido donde se ubica el panel. Por defecto "left". */
  side?: "left" | "right" | undefined;
  /**
   * Se pliega mientras una pantalla lo pide con `useKapiPanelCollapse()` (dentro de `KapiShell`), sólo
   * en escritorio y sin cambiar `open` ni llamar a `onOpenChange`: al irse la pantalla vuelve a como
   * estaba. @default true a la izquierda (el panel de navegación), false a la derecha
   */
  collapseOnRequest?: boolean | undefined;
  /**
   * Qué queda al plegar en desktop: `mini` (default) deja una tira de íconos
   * (los `KapiPanelItem`, ítems de `KapiContextSections` y cabeceras de `KapiPanelGroup`) con tooltip y avisos,
   * o la inicial de la etiqueta si no hay ícono; `hidden` deja sólo el botón de reabrir;
   * `none` no deja nada (ni tira, ni botón, ancho 0). CUIDADO con `none`: con `open` sin controlar, al plegar el
   * panel no hay forma de volver a abrirlo; exige `open` + `onOpenChange` y un gesto propio para reabrir. En
   * móvil siempre es un drawer y el modo no aplica.
   */
  collapsedMode?: KapiPanelCollapsedMode | "none" | undefined;
  /**
   * Saca el botón de plegar de la cabecera, para una app que controla `open` con su propio gesto.
   * El de reabrir lo sigue decidiendo `collapsedMode`; en móvil el drawer se sigue cerrando con el
   * fondo y con Escape. Con `open` sin controlar y `collapsedMode="none"` no queda forma de plegar
   * ni de reabrir: pásalo junto con `open` + `onOpenChange`.
   * @default false
   */
  hideCollapse?: boolean | undefined;
  /**
   * Muestra un separador para cambiar el ancho del panel en desktop, con el puntero o con las flechas. En móvil
   * (drawer) no aplica. Solo actúa con el panel desplegado.
   * @default false
   */
  resizable?: boolean | undefined;
  /**
   * Ancho en px (estado controlado), acotado entre `minWidth` y `maxWidth`. Si se omite, el slot maneja su
   * propio ancho. En móvil el drawer ignora el ancho.
   */
  width?: number | undefined;
  /** Ancho inicial en px no controlado. Por defecto: 258. */
  defaultWidth?: number | undefined;
  /** Se llama con el ancho nuevo en px, ya acotado, en cada paso del arrastre o del teclado. */
  onWidthChange?: ((width: number) => void) | undefined;
  /**
   * Entre qué anchos se arrastra, con nombre: `"normal"` 200–420px (navegación, filtros) o `"wide"`
   * 300–560px (un panel de lectura: la ficha de un documento, un detalle). `minWidth`/`maxWidth`
   * ganan sobre esto.
   * @default "normal"
   */
  resizeRange?: KapiContextSlotResizeRange | undefined;
  /**
   * Ancho mínimo en px, en desuso: mejor `resizeRange`.
   * @default 200
   */
  minWidth?: number | undefined;
  /**
   * Ancho máximo en px, en desuso: mejor `resizeRange`.
   * @default 420
   */
  maxWidth?: number | undefined;
  /** Nombre accesible del `<aside>` del panel; gana sobre `labels.region`. */
  "aria-label"?: string | undefined;
  /** Textos de plegar/desplegar. */
  labels?: KapiLabelsOverride<KapiContextSlotLabels> | undefined;
  /**
   * Clases por parte (`root`, `resize`, `inner`, `reopen`, `bar`, `backdrop`, `panel`, `head`, `actions`):
   * `classNames={{ backdrop: "mi-cortina" }}`. Se suman a las propias, sin reemplazarlas. Cada parte
   * además lleva `data-slot="contextSlot-<parte>"`.
   */
  classNames?: KapiContextSlotClassNames | undefined;
};

/** Texto del ítem activo (`aria-current="page"`) de un panel: su etiqueta, sin ícono ni aviso. */
const activeSectionLabel = (root: Element): string | null => {
  const item = root.querySelector('[aria-current="page"]');
  if (item === null) return null;
  const label = item.querySelector(".kapi-ctxitem__label, .kapi-ctxitem__main, .kapi-ctxrec__name") ?? item;
  const text = label.textContent?.trim() ?? "";
  return text === "" ? null : text;
};

/**
 * Panel contextual plegable (OPCIONAL en el shell). Desktop: colapsa su ancho con
 * animación (258px ↔ 44px con botón de reabrir). Móvil: drawer superpuesto con backdrop.
 * Funciona con o sin rail: no depende de él.
 *
 * En móvil el panel se reabre con una FILA en el flujo, arriba del contenido (parte `bar`,
 * `.kapi-ctxslot__bar`): de borde a borde, con el título del panel y la sección actual (el ítem con
 * `aria-current="page"`, p. ej. «Secciones · Vencidos»). Va fuera del drawer, como hermana del slot,
 * así que en `KapiShell` y `KapiAppFrame` queda entre la cabecera y el `<main>`; nunca flota, así
 * que no tapa nada. En escritorio el botón de reabrir sigue en el riel de 44px.
 */
/** `region` es el nombre del panel (sin `aria-label`); `resize`, el del separador de `resizable`. */
export type KapiContextSlotLabels = { collapse: string; expand: string; region: string; resize: string };

export const DEFAULT_CONTEXT_SLOT_LABELS: KapiContextSlotLabels = {
  collapse: "Plegar panel",
  expand: "Desplegar panel",
  region: "Panel contextual",
  resize: "Redimensionar panel"
};

export const KapiContextSlot = ({
  title,
  actions,
  children,
  tools,
  footer,
  wrapLabels = false,
  open,
  defaultOpen,
  onOpenChange,
  side = "left",
  collapseOnRequest,
  collapsedMode = "mini",
  hideCollapse = false,
  resizable = false,
  width,
  defaultWidth,
  onWidthChange,
  resizeRange = "normal",
  minWidth: minWidthAsked,
  maxWidth: maxWidthAsked,
  "aria-label": ariaLabelProp,
  labels,
  className,
  classNames,
  style,
  id,
  ref
}: KapiContextSlotProps) => {
  const minWidth = minWidthAsked ?? RESIZE_RANGES[resizeRange].min;
  const maxWidth = maxWidthAsked ?? RESIZE_RANGES[resizeRange].max;
  const tx = useLabels("contextSlot", DEFAULT_CONTEXT_SLOT_LABELS, labels);
  /*
   * El `<aside>` es un landmark, así que NECESITA un nombre, y el nombre tiene que ser EL QUE SE
   * VE. Antes caía siempre en la constante `tx.region` ("Panel contextual") y el `title` no
   * entraba: con dos paneles en una pantalla quedaban dos landmarks idénticos —lo caza `axe` con
   * `landmark-unique`— y quien usa lector oía «Panel contextual» mientras quien ve leía
   * «Secciones». Ahora lo nombra su propio título vía `aria-labelledby`, que además no puede
   * desincronizarse del texto: es el mismo nodo.
   *
   * Sólo cuando el título es TEXTO. `title` es un `ReactNode`, así que puede ser un ícono o un
   * nodo sin palabras: apuntarle `aria-labelledby` ahí daría un nombre vacío, que es peor que
   * uno genérico. En ese caso manda `labels.region`, que es traducible y para eso está.
   */
  const tituloId = useId();
  // Los botones de plegar y reabrir apuntan al panel con `aria-controls`: el `id` del consumidor
  // si lo trajo, si no uno propio.
  const autoId = useId();
  const panelId = id ?? autoId;
  const tituloEsTexto = typeof title === "string" && title.trim() !== "";
  const nombrePorTitulo = ariaLabelProp === undefined && tituloEsTexto;
  const ariaLabel = ariaLabelProp ?? (nombrePorTitulo ? undefined : tx.region);
  const right = side === "right";
  // Collapsing moves the panel toward its own edge; reopening points back to the content.
  const FoldIcon = right ? ChevronsRight : ChevronsLeft;
  const ReopenIcon = right ? ChevronsLeft : ChevronsRight;
  // El estado inicial mira la query ANGOSTA, no la de celular. `openOnZoneCross` sólo actúa en el
  // CRUCE de franja, así que al montar directamente en angosto no hay cruce y el panel se quedaba
  // abierto comiéndose el ancho: medido a 834px, contenido en 484 en vez de 698. La query angosta
  // cubre las dos franjas sin lugar, porque `(max-width: 768px)` está contenida en
  // `(max-width: 1024px)`.
  // Con SSR, el servidor (y la hidratación) no conocen el viewport: arranca abierto, como en ancho,
  // y si el viewport real es angosto lo pliega el cruce de franja de abajo al hidratar.
  const hydrated = useHydrated();
  const [isOpen, setOpen] = useControllableState<boolean>(
    open,
    () => defaultOpen ?? (hydrated ? !matchesQuery(SHELL_NARROW_QUERY) : true),
    onOpenChange
  );

  // Cruce de franja (rotar, redimensionar). Son TRES y no dos: móvil cierra el drawer, el
  // escritorio angosto pliega el panel a su riel, y al llegar a una ventana ancha se restaura lo
  // que el usuario tenía donde sí había lugar. El porqué del 1024 está en `SHELL_NARROW_QUERY`.
  // Este efecto va ANTES del que recuerda el estado ancho, para leerlo antes de que se pise.
  const mobile = useMediaQuery(SHELL_MOBILE_QUERY);
  const narrow = useMediaQuery(SHELL_NARROW_QUERY);
  const zona = shellZone(mobile, narrow);
  const zonaPrevia = useRef(zona);
  const lastDesktopOpen = useRef(zona === "wide" ? isOpen : (defaultOpen ?? true));
  useEffect(() => {
    const next = openOnZoneCross(zonaPrevia.current, zona, lastDesktopOpen.current);
    zonaPrevia.current = zona;
    if (next !== null && next !== isOpen) setOpen(next);
  }, [zona, isOpen, setOpen]);
  useEffect(() => {
    if (zona === "wide") lastDesktopOpen.current = isOpen;
  }, [zona, isOpen]);

  // Ancho: controlado o interno. `null` = intacto, rige el ancho base del CSS (`--kapi-ctxslot-w`).
  const [rawWidth, setWidth] = useControllableState<number | null, number>(
    width,
    defaultWidth ?? null,
    onWidthChange
  );
  const [resizing, setResizing] = useState(false);
  const slotRef = useRef<HTMLDivElement>(null);
  const slotRefs = useMergedRefs(slotRef, ref);
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);
  const liveWidth = rawWidth === null ? null : clampCtxPanelWidth(rawWidth, minWidth, maxWidth);
  const currentWidth = () => liveWidth ?? slotRef.current?.offsetWidth ?? DEFAULT_CTXPANEL_WIDTH;
  const commitWidth = (next: number) => {
    if (next === liveWidth) return;
    setWidth(next);
  };
  const onHandleDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragRef.current = { startX: e.clientX, startWidth: currentWidth() };
    e.currentTarget.setPointerCapture(e.pointerId);
    setResizing(true);
    e.preventDefault();
  };
  const onHandleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    commitWidth(
      ctxPanelWidthFromDrag(
        physicalSide(side, directionOf(e.currentTarget)),
        drag.startWidth,
        drag.startX,
        e.clientX,
        minWidth,
        maxWidth
      )
    );
  };
  const onHandleUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setResizing(false);
  };
  const onHandleKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const next = stepCtxPanelWidth(
      physicalSide(side, directionOf(e.currentTarget)),
      currentWidth(),
      e.key,
      minWidth,
      maxWidth
    );
    if (next === null) return;
    e.preventDefault();
    commitWidth(next);
  };
  // La variable la leen el slot y su interior (una sola fuente); el drawer móvil no la usa.
  const widthStyle =
    liveWidth === null ? style : ({ ...style, "--kapi-ctxslot-w": `${liveWidth}px` } as CSSProperties);

  // En celular el panel es un drawer superpuesto: Escape lo pliega, igual que tocar el backdrop. Sólo
  // Escape (el clic afuera ya es del backdrop) y sólo como drawer: en escritorio el panel es
  // persistente y Escape le pertenece a lo que tenga el foco. Con el foco adentro, el handler del
  // contenedor consume la tecla ahí y no llega a los `onKeyDown` de la app que lo envuelven.
  // Una pantalla pidió el panel plegado (`useKapiPanelCollapse`): se pliega SÓLO la vista, sin tocar
  // `isOpen` (ni `onOpenChange`), así lo que la app guarda queda intacto y al irse vuelve solo. Si la
  // persona lo despliega a mano durante la visita, gana hasta que se va la pantalla.
  const { requested } = useContext(KapiPanelCollapseContext);
  const [expandedByHand, setExpandedByHand] = useState(false);
  if (!requested && expandedByHand) setExpandedByHand(false);
  const forced = (collapseOnRequest ?? !right) && requested && !expandedByHand && !mobile && isOpen;
  const shown = forced ? false : isOpen;

  const onDrawerKeyDown = useDismiss(mobile && isOpen, {
    zones: [slotRef],
    outside: false,
    onDismiss: () => setOpen(false)
  });

  const mini = resolveMini({ collapsedMode, open: shown, mobile });
  const gone = resolveGone({ collapsedMode, open: shown, mobile });

  // En celular, la fila de reabrir nombra la sección actual: el ítem marcado con
  // `aria-current="page"` dentro del panel. El panel plegado sigue montado (inerte), así que se lee
  // del DOM, y un observador la sigue cuando la app cambia el ítem activo.
  const [section, setSection] = useState<string | null>(null);
  useEffect(() => {
    const el = slotRef.current;
    if (!mobile || el === null || typeof MutationObserver === "undefined") return;
    const read = () => setSection(activeSectionLabel(el));
    read();
    const mo = new MutationObserver(read);
    mo.observe(el, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["aria-current"]
    });
    return () => mo.disconnect();
  }, [mobile]);

  // Desplegar a mano durante un pedido gana hasta que se va la pantalla (también si estaba plegado
  // por la persona: si no, al abrirse lo volvería a plegar el pedido).
  const expand = useCallback(() => {
    if (requested) setExpandedByHand(true);
    setOpen(true);
  }, [requested, setOpen]);
  // Con `tools` o `footer` el cuerpo es el único que scrollea; el hook se llama siempre (reglas de hooks) y
  // sólo se engancha al nodo cuando existe.
  const hasTools = tools !== undefined && tools !== null && tools !== false;
  const split = footer !== undefined || hasTools;
  const { ref: bodyRef, edges } = useScrollEdges<HTMLDivElement>({ axis: "y" });
  const miniState = useMemo<KapiPanelMiniState>(
    () => ({ mini, expand, tooltipSide: right ? "start" : "end" }),
    [mini, expand, right]
  );

  return (
    <>
      <div
        ref={slotRefs}
        id={panelId}
        {...slot(
          CONTEXT_SLOT_SLOTS,
          "root",
          classNames,
          right && "kapi-ctxslot--right",
          !shown && "is-collapsed",
          resizing && "is-resizing",
          mini && "is-mini kapi-navmini",
          gone && "is-gone",
          className
        )}
        style={widthStyle}
        onKeyDown={onDrawerKeyDown}
      >
        {/* `inert` y no sólo CSS: el contenido de un panel plegado no puede quedar en el orden de
            tabulación, y `visibility: hidden` heredado NO alcanza, porque cualquier descendiente que
            declare `visibility: visible` lo pisa — `.kapi-panelgroup__body` de un grupo abierto y la
            región de un acordeón abierto hacen exactamente eso. Medido en Chromium sobre el build:
            con el panel en 44px y `visibility: hidden` en el interior, los 19 controles seguían
            recibiendo foco. En mini no va, porque ahí el interior ES la tira visible. */}
        <div {...slot(CONTEXT_SLOT_SLOTS, "inner", classNames)} inert={!shown && !mini}>
          <aside
            {...slot(CONTEXT_SLOT_SLOTS, "panel", classNames)}
            {...(ariaLabel === undefined ? { "aria-labelledby": tituloId } : { "aria-label": ariaLabel })}
            data-split={split ? "" : undefined}
          >
            <div {...slot(CONTEXT_SLOT_SLOTS, "head", classNames)}>
              <span id={tituloId}>{title}</span>
              <div {...slot(CONTEXT_SLOT_SLOTS, "actions", classNames)}>
                {actions}
                {!hideCollapse && (
                  <button
                    type="button"
                    className="kapi-paneltoggle"
                    onClick={() => setOpen(false)}
                    aria-label={tx.collapse}
                    aria-expanded={shown}
                    aria-controls={panelId}
                  >
                    <FoldIcon className="kapi-flip-rtl" size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <KapiPanelMiniContext.Provider value={miniState}>
              <PanelLabelWrapContext.Provider value={wrapLabels}>
                {split ? (
                  <>
                    {hasTools && !mini && (
                      <div {...slot(CONTEXT_SLOT_SLOTS, "tools", classNames)}>{tools}</div>
                    )}
                    <div
                      ref={bodyRef}
                      {...slot(CONTEXT_SLOT_SLOTS, "body", classNames, "kapi-fade-y")}
                      data-edge-start={edges.start ? "" : undefined}
                      data-edge-end={edges.end ? "" : undefined}
                    >
                      {children}
                    </div>
                    {footer !== undefined && footer !== null && (
                      <div {...slot(CONTEXT_SLOT_SLOTS, "footer", classNames)}>{footer}</div>
                    )}
                  </>
                ) : (
                  children
                )}
              </PanelLabelWrapContext.Provider>
            </KapiPanelMiniContext.Provider>
          </aside>
        </div>
        {/* After the panel, not before: it is absolutely positioned on the edge, so the DOM order
            only decides the Tab order, and first it was the first Tab stop of the whole page,
            ahead of the navigation the panel holds. */}
        {resizable && shown && !mobile && (
          <div
            {...slot(CONTEXT_SLOT_SLOTS, "resize", classNames)}
            role="separator"
            aria-orientation="vertical"
            aria-label={tx.resize}
            aria-valuemin={minWidth}
            aria-valuemax={maxWidth}
            aria-valuenow={clampCtxPanelWidth(liveWidth ?? DEFAULT_CTXPANEL_WIDTH, minWidth, maxWidth)}
            tabIndex={0}
            onPointerDown={onHandleDown}
            onPointerMove={onHandleMove}
            onPointerUp={onHandleUp}
            onPointerCancel={onHandleUp}
            onKeyDown={onHandleKey}
          />
        )}
        {/* Reabrir el panel plegado en escritorio: vive dentro del riel de 44px. En celular no se
            dibuja: ahí reabre la fila de abajo, fuera del drawer. */}
        {!gone && !mobile && (
          <button
            type="button"
            {...slot(CONTEXT_SLOT_SLOTS, "reopen", classNames, "kapi-paneltoggle")}
            onClick={expand}
            // Open, the button is only faded out (it fades back in when the panel folds), so
            // `inert` takes it out of the Tab order and the accessibility tree meanwhile.
            inert={shown}
            aria-label={tx.expand}
            aria-expanded={shown}
            aria-controls={panelId}
          >
            <ReopenIcon className="kapi-flip-rtl" size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>
      {/* Sólo visible en móvil (drawer): tocar afuera pliega el panel. */}
      <div
        {...slot(CONTEXT_SLOT_SLOTS, "backdrop", classNames)}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      {/* Reabrir en celular: una fila EN EL FLUJO arriba del contenido, no un flotante. Los
          flotantes tapaban algo (el de arriba, el título; el de abajo, el comienzo de las etiquetas
          de las tarjetas); una fila en el flujo no puede tapar nada, y nombrar la sección actual
          además orienta. Va fuera del drawer, como hermana, así el drawer no cambia y conserva su
          animación; el CSS la sube arriba (`order: -1`) en la columna de `KapiShell`/`KapiAppFrame`. */}
      {mobile && (
        <button
          type="button"
          {...slot(CONTEXT_SLOT_SLOTS, "bar", classNames, right && "kapi-ctxslot__bar--right")}
          onClick={expand}
          aria-expanded={shown}
          aria-controls={panelId}
        >
          <ReopenIcon className="kapi-flip-rtl" size={16} strokeWidth={2} aria-hidden="true" />
          <span className="kapi-ctxslot__bartext">
            {title}
            {/* Una sección que se llama como el panel («Personas · Personas») no agrega nada. */}
            {section !== null && section !== title && ` · ${section}`}
          </span>
          <span className="kapi-sr-only"> ({tx.expand})</span>
        </button>
      )}
    </>
  );
};
