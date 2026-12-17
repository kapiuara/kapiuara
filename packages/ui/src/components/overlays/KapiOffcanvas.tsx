import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode
} from "react";
import { createPortal } from "react-dom";
import type { KapiCloseReason } from "../closeReason";
import { X } from "lucide-react";
import { maxTransitionMs, resolveDismiss } from "./dialogUtils";
import {
  DEFAULT_PUSH_OFFSET,
  DEFAULT_PUSH_RATIO,
  depthOf,
  levelOf,
  offcanvasStackStore,
  phaseReducer,
  pushTransform,
  type OffcanvasPhase
} from "./offcanvasStack";
import {
  companionDockClasses,
  isCompanionActive,
  resolveCompanionOrder,
  supportsCompanion,
  resolveCompanionWidth
} from "./offcanvasCompanion";
import {
  DEFAULT_OFFCANVAS_MIN_WIDTH,
  resolveInitialWidth,
  resolveMaxWidth,
  stepOffcanvasWidth,
  widthFromDrag
} from "./offcanvasResize";
import {
  normalizeSide,
  pushForSide,
  resolveOffcanvasSide,
  sideDataAttr,
  sizeVar,
  type KapiOffcanvasSide
} from "./offcanvasSide";
import { usePortalRoot, useBackdropClose, useNativeDialog, useTrappedDialogWarning } from "./useNativeDialog";
import { useExitPresence, useFrozenWhileClosing } from "./useExitPresence";
import type { KapiWidth } from "../scaleLogic";
import "./KapiOffcanvas.css";
import { useKapiDir, useLabels } from "../locale/KapiLocaleProvider";
import { resolveDirection, type KapiDir } from "../../hooks/directionLogic";
import type { KapiRootProps } from "../rootProps";
import { slot } from "../slotsLogic";
import type { KapiClassNames } from "../slotCatalog";
import { OFFCANVAS_SLOTS as SLOTS } from "./offcanvasSlots";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useScrollEdges } from "../../hooks/useScrollEdges";
import { computedStyleOf, winOf } from "../../hooks/ownerDocument";

/**
 * Partes de `KapiOffcanvas` que acepta `classNames`: `root` (el `<dialog>`), `dock`, `panel`, `resize`,
 * `head`, `title`, `subtitle`, `close`, `body`, `footer` y las del panel acompañante (`companion`,
 * `companionHead`, `companionTitle`, `companionSubtitle`, `companionClose`, `companionBody`, `companionFooter`).
 */
export type KapiOffcanvasClassNames = KapiClassNames<"offcanvas">;

export const DEFAULT_OFFCANVAS_WIDTH = 520;
/** Margen sobre el tiempo de transición antes de forzar el desmontaje (pestaña oculta, etc.). */
const EXIT_FALLBACK_MS = 120;

export type KapiOffcanvasCompanion = {
  /** Controlado. Con true el panel se acopla junto al drawer, en el mismo borde. */
  open: boolean;
  children: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Ancho: un nombre de la escala (`sm` … `xl`, `full`), number (px) o string CSS. Default 400. */
  width?: KapiWidth | undefined;
  /** Zona fija inferior del panel acompañante. */
  footer?: ReactNode;
  /** X del encabezado: cierra sólo el acompañante (el padre pone `open: false`). */
  onClose?: (() => void) | undefined;
  closeLabel?: string | undefined;
};

/** `close` es la X del panel (sin `closeLabel`); `closePanel`, la del acompañante. */
export type KapiOffcanvasLabels = { resize: string; close: string; closePanel: string };

export const DEFAULT_OFFCANVAS_LABELS: KapiOffcanvasLabels = {
  resize: "Redimensionar panel",
  close: "Cerrar",
  closePanel: "Cerrar panel"
};

/**
 * `className`/`style`/`id` (`KapiRootProps`) van al `<dialog>` (`.kapi-offc`, el contenedor que
 * ubica las tarjetas); las variables calculadas (tamaño, empuje) ganan sobre `style`.
 */
/** Hasta qué corte la tarjeta lateral ocupa todo el ancho: `md` (≤768px), `sm` (≤480px) o nunca (`false`). */
export type KapiOffcanvasFullWidthBelow = "md" | "sm" | false;

export type KapiOffcanvasProps = KapiRootProps<HTMLDialogElement> & {
  /** Controlado. Al pasar a false corre la animación de salida y recién después se desmonta. */
  open: boolean;
  /** Pedido de cierre: `reason` dice si fue la X, el fondo o Escape. El padre pone `open={false}`. */
  onClose: (reason: KapiCloseReason) => void;
  /** Título del header del panel (también nombra al diálogo). */
  title: ReactNode;
  /** Texto secundario bajo el título. */
  subtitle?: ReactNode | undefined;
  /** Contenido del cuerpo del panel (con scroll propio). */
  children?: ReactNode | undefined;
  /** Zona fija inferior (botones). */
  footer?: ReactNode | undefined;
  /**
   * Borde desde el que se abre. Default `"right"`. `"start"`/`"end"` siguen la dirección del texto
   * (el `dir` de la raíz `.kapi` o el del `KapiLocaleProvider`): `"end"` es la derecha en LTR y la
   * izquierda en RTL.
   */
  side?: KapiOffcanvasSide | undefined;
  /**
   * Ancho de la tarjeta (sólo `left` / `right`): un nombre de la escala compartida (`sm` 640 · `md` 880 ·
   * `lg` 1180 · `xl` 1440, `--kapi-width-*`; `full` = 100%), number (px) o string CSS. Default 520.
   * En el celular ocupa `calc(100% - 20px)` (ver `fullWidthBelow`). Se ignora en `top` / `bottom` (ocupan todo el ancho).
   */
  width?: KapiWidth | undefined;
  /**
   * Hasta qué ancho de pantalla la tarjeta (`left` / `right`) ocupa todo el ancho, ignorando `width`:
   * `"md"` (≤768px, el default de siempre), `"sm"` (≤480px) o `false` (nunca: `width` vale también en el
   * celular, siempre dentro de los 10px de margen). Un menú de celular al 80 % es
   * `width="80%" fullWidthBelow={false}`.
   * @default "md"
   */
  fullWidthBelow?: KapiOffcanvasFullWidthBelow | undefined;
  /**
   * En una pantalla angosta se abre desde ABAJO, como una hoja (`"sm"` ≤480px, `"md"` ≤768px), con
   * 85 % de alto salvo que `height` diga otro; en una ancha, desde `side`. Reemplaza el
   * `useMediaQuery` de la app que elegía el borde según el teléfono.
   * @default false
   */
  sheetBelow?: KapiOffcanvasFullWidthBelow | undefined;
  /** Alto de la tarjeta (sólo `top` / `bottom`): number (px) o string CSS. Default `"60vh"`. Se ignora en `left` / `right`. */
  height?: number | string | undefined;
  /** Cuánto se achica este panel por cada panel abierto encima (0.04 = 4 %). Default 0.04. */
  pushRatio?: number | undefined;
  /** Cuánto se corre a la izquierda (px) por nivel, para asomar como carta detrás. Default 16. */
  pushOffset?: number | undefined;
  /** Click en el fondo cierra. Default true (o el de `dismissible`). */
  closeOnBackdrop?: boolean | undefined;
  /** Escape cierra. Default true (o el de `dismissible`). */
  closeOnEscape?: boolean | undefined;
  /** Muestra la X de cerrar. Con `false`, junto con `closeOnEscape={false}` y `closeOnBackdrop={false}`, solo cierran los botones propios. Default true. No toca la X del acompañante. */
  closeButton?: boolean | undefined;
  /**
   * `false` = bloqueante: apaga Escape, el click en el fondo y la X de una vez. Cada prop explícita
   * (`closeOnEscape`, `closeOnBackdrop`, `closeButton`) gana. Default true.
   */
  dismissible?: boolean | undefined;
  /** Textos fijos (handle de redimensionar, la X del panel y la del acompañante sin `closeLabel`). */
  labels?: KapiLabelsOverride<KapiOffcanvasLabels> | undefined;
  /** Nombre accesible de la X. Gana sobre `labels.close` ("Cerrar"). */
  closeLabel?: string | undefined;
  /**
   * Panel acompañante opcional, acoplado al lado INTERNO del drawer (a la izquierda de uno
   * `right`, a la derecha de uno `left`), ambos visibles a la vez en el mismo `<dialog>`.
   * Se ignora en `top` / `bottom`. En <900px se apila en columna (acompañante arriba).
   */
  companion?: KapiOffcanvasCompanion | undefined;
  /** Se llama cuando terminó la animación de salida y el panel se desmontó. */
  onExited?: (() => void) | undefined;
  /** Ancho regulable arrastrando el borde interno (sólo `left` / `right`). Default false. */
  resizable?: boolean | undefined;
  /** Ancho mínimo (px) al redimensionar. Default 320. */
  minWidth?: number | undefined;
  /** Ancho máximo (px) al redimensionar. Default: 90 % del viewport al momento de arrastrar. */
  maxWidth?: number | undefined;
  /** Se llama con el ancho (px) en cada cambio por arrastre o teclado. */
  onResize?: ((width: number) => void) | undefined;
  /** Clases por parte: `classNames={{ head: "mi-cabecera" }}`. Se suman a las propias; `root` se suma a `className`. */
  classNames?: KapiOffcanvasClassNames | undefined;
};

type DialogProps = Omit<KapiOffcanvasProps, "open" | "onExited"> & {
  /** Dirección del texto del contenido (la del provider o la del DOM). */
  textDir: KapiDir;
  stackId: string;
  phase: OffcanvasPhase;
  onEntered: () => void;
  onExited: () => void;
};

const OffcanvasDialog = ({
  textDir,
  stackId,
  phase,
  onEntered,
  onExited,
  onClose,
  title,
  subtitle,
  children,
  footer,
  side: sideAsked,
  width = DEFAULT_OFFCANVAS_WIDTH,
  height: heightAsked,
  sheetBelow = false,
  fullWidthBelow = "md",
  pushRatio = DEFAULT_PUSH_RATIO,
  pushOffset = DEFAULT_PUSH_OFFSET,
  closeOnBackdrop: closeOnBackdropProp,
  closeOnEscape: closeOnEscapeProp,
  closeButton: closeButtonProp,
  dismissible,
  closeLabel: closeLabelProp,
  labels,
  className,
  style: styleProp,
  id,
  ref: dialogRefProp,
  companion,
  resizable = false,
  minWidth = DEFAULT_OFFCANVAS_MIN_WIDTH,
  maxWidth,
  onResize,
  classNames
}: DialogProps) => {
  const tx = useLabels("offcanvas", DEFAULT_OFFCANVAS_LABELS, labels);
  const closeLabel = closeLabelProp ?? tx.close;
  const titleId = useId();
  const companionTitleId = useId();
  // `sheetBelow`: en una pantalla angosta, una hoja desde abajo (85 % de alto si no dicen otro).
  const sheet = useMediaQuery(
    sheetBelow === false ? "not all" : `(max-width: ${sheetBelow === "sm" ? 480 : 768}px)`
  );
  const sideProp = sheet ? "bottom" : sideAsked;
  const height = sheet && heightAsked === undefined ? "85%" : heightAsked;
  const side = normalizeSide(sideProp);
  const panelRef = useRef<HTMLDivElement>(null);
  // Señal de "sigue más abajo" en el cuerpo: el mismo motor y fade que las demás zonas con scroll.
  const { ref: bodyRef, edges } = useScrollEdges<HTMLDivElement>({ axis: "y" });
  const stack = useSyncExternalStore(
    offcanvasStackStore.subscribe,
    offcanvasStackStore.getSnapshot,
    offcanvasStackStore.getServerSnapshot
  );
  const depth = depthOf(stack, stackId);
  const level = Math.max(0, levelOf(stack, stackId));
  // Push is computed for the right edge, then mirrored (left) or disabled (top/bottom).
  const { scale, translateX } = pushForSide(side, pushTransform(depth, pushRatio, pushOffset));

  // Redimensionado: ancho vivo sembrado desde `width` (un string no numérico cae al default).
  const [liveWidth, setLiveWidth] = useState(() => resolveInitialWidth(width, DEFAULT_OFFCANVAS_WIDTH));
  const [resizing, setResizing] = useState(false);
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);
  const onResizeRef = useRef(onResize);
  onResizeRef.current = onResize;

  const applyWidth = (next: number) => {
    setLiveWidth(next);
    if (next !== liveWidth) onResizeRef.current?.(next);
  };
  const onHandleDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    // Se parte del ancho real renderizado (puede estar limitado por el viewport).
    const rendered = panelRef.current?.offsetWidth ?? liveWidth;
    dragRef.current = { startX: e.clientX, startWidth: rendered };
    e.currentTarget.setPointerCapture(e.pointerId);
    setResizing(true);
    e.preventDefault();
  };
  const onHandleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const max = resolveMaxWidth(maxWidth, (winOf(panelRef.current) ?? window).innerWidth);
    applyWidth(widthFromDrag(side, drag.startWidth, drag.startX, e.clientX, minWidth, max));
  };
  const onHandleUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setResizing(false);
  };
  const onHandleKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const max = resolveMaxWidth(maxWidth, (winOf(panelRef.current) ?? window).innerWidth);
    const next = stepOffcanvasWidth(side, liveWidth, e.key, minWidth, max);
    if (next === null) return;
    e.preventDefault();
    e.stopPropagation();
    applyWidth(next);
  };

  const canClose = phase === "open";
  const requestClose = canClose ? onClose : undefined;
  const dismiss = resolveDismiss({
    dismissible,
    closeOnEscape: closeOnEscapeProp,
    closeOnBackdrop: closeOnBackdropProp,
    closeButton: closeButtonProp
  });
  const { closeOnEscape, closeOnBackdrop, closeButton } = dismiss;
  const { ref, dialogProps } = useNativeDialog({
    onRequestClose: closeOnEscape ? () => requestClose?.("escape") : undefined
  });
  const dialogRefs = useMergedRefs(ref, dialogRefProp);
  const backdrop = useBackdropClose(closeOnBackdrop ? () => requestClose?.("backdrop") : undefined);
  useTrappedDialogWarning("KapiOffcanvas", dismiss, ref);

  // Registro en la pila: el orden de montaje = orden de apertura (igual que el top-layer).
  useLayoutEffect(() => {
    offcanvasStackStore.dispatch({ type: "add", id: stackId });
    return () => offcanvasStackStore.dispatch({ type: "remove", id: stackId });
  }, [stackId]);

  // Entrada: con el <dialog> ya abierto (hook de arriba) se confirma el estado "closed"
  // con un reflow y recién después se pasa a "open" => la transición arranca desde afuera.
  const onEnteredRef = useRef(onEntered);
  onEnteredRef.current = onEntered;
  useLayoutEffect(() => {
    void panelRef.current?.getBoundingClientRect();
    onEnteredRef.current();
  }, []);

  // Salida: esperar el transitionend real del panel (con respaldo por timer).
  const onExitedRef = useRef(onExited);
  onExitedRef.current = onExited;
  useEffect(() => {
    if (phase !== "exit") return undefined;
    const panel = panelRef.current;
    if (!panel) {
      onExitedRef.current();
      return undefined;
    }
    const style = computedStyleOf(panel);
    const total = maxTransitionMs(style.transitionDuration, style.transitionDelay);
    if (total <= 0) {
      onExitedRef.current();
      return undefined;
    }
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      onExitedRef.current();
    };
    const onEnd = (e: TransitionEvent) => {
      if (e.target === panel && e.propertyName === "transform") finish();
    };
    panel.addEventListener("transitionend", onEnd);
    const timer = window.setTimeout(finish, total + EXIT_FALLBACK_MS);
    return () => {
      done = true;
      panel.removeEventListener("transitionend", onEnd);
      window.clearTimeout(timer);
    };
  }, [phase]);

  // Dinámicos por naturaleza (tamaño del usuario + empuje calculado): únicas variables inline.
  // `side="right"` (default) produce exactamente las mismas variables que antes.
  const canResize = resizable && (side === "left" || side === "right");
  const size = sizeVar(side, width, height, `${DEFAULT_OFFCANVAS_WIDTH}px`);
  // Con resizable el ancho interno manda sobre la prop estática.
  if (canResize) size.value = `${liveWidth}px`;
  const style = {
    ...styleProp,
    [size.name]: size.value,
    "--kapi-offc-push-x": `${translateX}px`,
    "--kapi-offc-push-s": scale
  } as CSSProperties;

  // top/bottom ignore the companion: a second panel cannot dock "beside" a full-width strip.
  const companionOpen = isCompanionActive(side, companion);
  // Salida del compañero: mismo hook que el modal. Con `open: false` el panel sigue montado
  // (`closing`, que dispara el keyframe de salida) hasta su `animationend`, con respaldo por timer
  // derivado del CSS computado; con movimiento reducido o duración 0 se desmonta en el acto.
  const companionRef = useRef<HTMLDivElement>(null);
  const { present: companionPresent, closing: companionClosing } = useExitPresence(
    companionOpen,
    companionRef
  );
  // Mientras sale hace falta su contenido aunque el padre ya lo haya soltado (`companion` undefined).
  const lastCompanion = useRef(companion);
  if (companion) lastCompanion.current = companion;
  const shownCompanion = companion ?? lastCompanion.current;
  // El dock se queda en modo flex durante la salida: si no, el layout saltaría antes de animar.
  const companionActive = companionPresent && supportsCompanion(side) && shownCompanion !== undefined;
  // RTL: el cascarón se acomoda en físico (sus lados `left`/`right` ya están resueltos), así que va con
  // `dir="ltr"`; cada tarjeta recupera el RTL para su contenido. En LTR no se agrega nada.
  const rtl = textDir === "rtl";
  const panelDir = rtl ? ({ dir: "rtl" } as const) : {};
  const mainPanel = (
    <div key="main" ref={panelRef} {...slot(SLOTS, "panel", classNames)} {...panelDir}>
      {canResize && (
        <div
          {...slot(SLOTS, "resize", classNames)}
          role="separator"
          aria-orientation="vertical"
          aria-label={tx.resize}
          aria-valuemin={minWidth}
          aria-valuemax={resolveMaxWidth(
            maxWidth,
            typeof window === "undefined" ? undefined : window.innerWidth
          )}
          aria-valuenow={liveWidth}
          tabIndex={0}
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
          onKeyDown={onHandleKey}
        />
      )}
      <div {...slot(SLOTS, "head", classNames)}>
        <div>
          <div id={titleId} {...slot(SLOTS, "title", classNames)}>
            {title}
          </div>
          {subtitle && <div {...slot(SLOTS, "subtitle", classNames)}>{subtitle}</div>}
        </div>
        {closeButton && (
          <button
            type="button"
            {...slot(SLOTS, "close", classNames)}
            onClick={() => requestClose?.("close-button")}
            aria-label={closeLabel}
          >
            <X size={17} strokeWidth={2.2} />
          </button>
        )}
      </div>
      <div
        ref={bodyRef}
        {...slot(SLOTS, "body", classNames, "kapi-fade-y")}
        /* Una región que scrollea sin nada enfocable adentro no la puede recorrer un teclado, y
           axe lo marca como serio (`scrollable-region-focusable`). Es el mismo motivo por el que
           el cuerpo de `KapiTable` y el de `KapiScrollArea` llevan `tabIndex`. Va sólo cuando
           scrollea de verdad —`edges` es falso en los dos lados sin desborde— para no sumar una
           parada de tabulación que no hace nada. */
        tabIndex={edges.start || edges.end ? 0 : undefined}
        data-edge-start={edges.start ? "" : undefined}
        data-edge-end={edges.end ? "" : undefined}
      >
        {children}
      </div>
      {footer && <div {...slot(SLOTS, "footer", classNames)}>{footer}</div>}
    </div>
  );
  const companionPanel =
    shownCompanion && companionActive ? (
      <div
        key="companion"
        ref={companionRef}
        data-closing={companionClosing || undefined}
        inert={companionClosing || undefined}
        {...slot(SLOTS, "companion", classNames, SLOTS.parts.panel)}
        {...panelDir}
        role="complementary"
        aria-labelledby={shownCompanion.title ? companionTitleId : undefined}
        style={{ "--kapi-offc-companion-w": resolveCompanionWidth(shownCompanion.width) } as CSSProperties}
      >
        {(shownCompanion.title || shownCompanion.onClose) && (
          <div {...slot(SLOTS, "companionHead", classNames)}>
            <div>
              <div id={companionTitleId} {...slot(SLOTS, "companionTitle", classNames)}>
                {shownCompanion.title}
              </div>
              {shownCompanion.subtitle && (
                <div {...slot(SLOTS, "companionSubtitle", classNames)}>{shownCompanion.subtitle}</div>
              )}
            </div>
            {shownCompanion.onClose && (
              <button
                type="button"
                {...slot(SLOTS, "companionClose", classNames)}
                onClick={shownCompanion.onClose}
                aria-label={shownCompanion.closeLabel ?? tx.closePanel}
              >
                <X size={17} strokeWidth={2.2} />
              </button>
            )}
          </div>
        )}
        <div {...slot(SLOTS, "companionBody", classNames)}>{shownCompanion.children}</div>
        {shownCompanion.footer && (
          <div {...slot(SLOTS, "companionFooter", classNames)}>{shownCompanion.footer}</div>
        )}
      </div>
    ) : null;
  // Keyed siblings under one stable parent: toggling the companion never remounts the main panel.
  const panels = resolveCompanionOrder(side)
    .map((p) => (p === "main" ? mainPanel : companionPanel))
    .filter((p): p is ReactElement => p !== null);

  return (
    <dialog
      ref={dialogRefs}
      id={id}
      {...slot(SLOTS, "root", classNames, resizing && "is-resizing", className)}
      data-side={sideDataAttr(side)}
      data-full-width={
        fullWidthBelow === "md" ? undefined : fullWidthBelow === false ? "never" : fullWidthBelow
      }
      data-state={phase === "open" ? "open" : "closed"}
      data-level={level}
      data-pushed={depth > 0 ? "" : undefined}
      {...(rtl ? { dir: "ltr" } : {})}
      aria-modal="true"
      aria-labelledby={titleId}
      style={style}
      {...dialogProps}
      {...backdrop}
    >
      <div {...slot(SLOTS, "dock", classNames, companionDockClasses(companionActive))}>{panels}</div>
    </dialog>
  );
};

/**
 * Offcanvas: tarjeta flotante que entra desde un borde (`side`, default la
 * derecha; también izquierda, arriba o abajo), sobre `<dialog>`
 * nativo (`showModal()`): focus trap, Escape, `::backdrop`, `inert` del fondo y
 * restauración de foco los da el navegador.
 *
 * Es APILABLE: abrir otro `KapiOffcanvas` mientras éste está abierto (anidado
 * declarativamente, o vía `KapiOffcanvasStack` / `useKapiOffcanvasStack`) empuja
 * este panel hacia atrás (escala + corrimiento, `pushRatio` / `pushOffset`). El
 * orden visual lo resuelve el top-layer del navegador (sin z-index).
 * El empuje aplica a `right` y `left` (espejado); en `top` / `bottom` los paneles
 * apilados no se empujan entre sí (el apilado vertical queda fuera de alcance).
 */
export const KapiOffcanvas = ({ open, onExited, side, ...props }: KapiOffcanvasProps) => {
  const id = useId();
  const providerDir = useKapiDir();
  const [phase, dispatch] = useReducer(phaseReducer, "unmounted" as OffcanvasPhase);
  const onExitedRef = useRef(onExited);
  onExitedRef.current = onExited;

  useLayoutEffect(() => {
    dispatch(open ? "open" : "close");
  }, [open]);

  // Un panel que se está cerrando deja de empujar al de abajo desde ese mismo instante.
  useLayoutEffect(() => {
    if (phase === "exit" || phase === "open") {
      offcanvasStackStore.dispatch({ type: "mark", id, state: phase === "exit" ? "closing" : "open" });
    }
  }, [phase, id]);

  // Saliendo dibuja lo último que mostró abierto: el padre puede haber limpiado el contenido. Mira
  // `open` y no `phase`: la fase pasa a `exit` en un layout effect, un render DESPUÉS de las props
  // ya limpias, y ese render habría recordado el contenido vacío.
  const shown = useFrozenWhileClosing(props, !open);
  const root = usePortalRoot();
  if (phase === "unmounted" || !root) return null;
  const textDir = resolveDirection(root, providerDir);

  return createPortal(
    <OffcanvasDialog
      {...shown}
      textDir={textDir}
      side={resolveOffcanvasSide(side, textDir)}
      stackId={id}
      phase={phase}
      onEntered={() => dispatch("entered")}
      onExited={() => {
        dispatch("exited");
        onExitedRef.current?.();
      }}
    />,
    root
  );
};
