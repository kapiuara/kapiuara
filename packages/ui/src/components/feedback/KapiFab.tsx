import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from "react";
import { createPortal } from "react-dom";
import { Plus, X } from "lucide-react";
import "./KapiFab.css";
import {
  clampFabPosition,
  fabPanelPlacement,
  isDragMove,
  resolveFabCorner,
  type FabLogicalCorner,
  type FabPhysicalCorner,
  type FabPanelPlacement,
  type FabPosition
} from "./fabLogic";
import { useKapiRoot } from "../../hooks/kapiRoot";
import { useDismiss } from "../../hooks/useDismiss";
import { onViewportChange } from "../../hooks/rafThrottle";
import { trackKeyboard } from "../../hooks/trackKeyboard";
import { layoutViewport, placementViewport } from "../../hooks/viewportInsetLogic";
import type { KapiRootProps } from "../rootProps";
import { useKapiDir, useLabels } from "../locale/KapiLocaleProvider";
import { resolveDirection } from "../../hooks/directionLogic";
import type { KapiLabelsOverride } from "../labelsLogic";
import { useMergedRefs } from "../../hooks/mergeRefs";
import { activeElementOf, winOf } from "../../hooks/ownerDocument";
import type { KapiClassNames } from "../slotCatalog";
import { slot } from "../slotsLogic";
import { FAB_SLOTS } from "./fabSlots";

/** Partes de `KapiFab` que acepta `classNames` (`root`, `panel`, `panelHead`, `panelTitle`, `panelClose`, `panelBody`, `actions`, `action`, `actionLabel`, `actionButton`, `main`, `mainIcon`). */
export type KapiFabClassNames = KapiClassNames<"fab">;

export type KapiFabAction = {
  label: string;
  icon?: ReactNode;
  onClick?: (() => void) | undefined;
};

/**
 * Rincón del FAB. Los lógicos (`bottom-end`…) siguen la dirección del texto (`end` = derecha en LTR,
 * izquierda en RTL); los físicos (`br` · `bl` · `tr` · `tl`) quedan siempre del mismo lado.
 */
export type KapiFabPlacement = FabPhysicalCorner | FabLogicalCorner;

export type KapiFabLabels = {
  /** Nombre accesible del botón principal (sin `label`). */
  action: string;
  /** Botón que cierra el panel (`panel` con `panelTitle`). */
  close: string;
};

export const DEFAULT_FAB_LABELS: KapiFabLabels = { action: "Acción", close: "Cerrar" };

/** Lo que recibe `panel` cuando es una función. */
export type KapiFabPanelApi = {
  /** Cierra el panel (por ejemplo, después de aplicar). */
  close: () => void;
};

/** Panel abierto sin arrastrar: sale del rincón de `position` hacia el centro de la ventana. */
const PANEL_FROM_CORNER: Record<FabPhysicalCorner, FabPanelPlacement> = {
  br: "up-end",
  bl: "up-start",
  tr: "down-end",
  tl: "down-start"
};

/** `className`/`style`/`id` van al contenedor flotante (portaleado); la posición arrastrada gana sobre `style`. */
export type KapiFabProps = KapiRootProps<HTMLDivElement> & {
  /** Clases por parte (`root` es el contenedor flotante, `action` cada acción del speed-dial). Se suman a las propias. */
  classNames?: KapiFabClassNames | undefined;
  /** Con acciones, el FAB se vuelve speed-dial. */
  actions?: readonly KapiFabAction[] | undefined;
  /** Ícono del botón principal. */
  icon?: ReactNode | undefined;
  /** Etiqueta accesible del botón principal; gana sobre `labels.action`. */
  label?: string | undefined;
  /** Textos fijos (clave `fab`). */
  labels?: KapiLabelsOverride<KapiFabLabels> | undefined;
  /** Click del botón único (sin `actions`). */
  onClick?: (() => void) | undefined;
  /**
   * Esquina del viewport donde se ubica: lógica (`bottom-end` · `bottom-start` · `top-end` · `top-start`,
   * sigue la dirección del texto) o física (`br` · `bl` · `tr` · `tl`, abajo/arriba y derecha/izquierda).
   * @default "bottom-end"
   */
  position?: KapiFabPlacement | undefined;
  /** Permite arrastrarlo (queda siempre dentro del viewport). */
  draggable?: boolean | undefined;
  /**
   * Contenido propio que el botón abre en un panel junto a él (un buscador, un formulario corto…). Como
   * función recibe `close`. Con `panel`, `actions` y `onClick` no se usan.
   */
  panel?: ReactNode | ((api: KapiFabPanelApi) => ReactNode) | undefined;
  /** Título visible del panel, con su botón de cerrar; también lo nombra. Sin él, el panel usa `label`. */
  panelTitle?: ReactNode | undefined;
  /** Panel o speed-dial abierto. Controlado. */
  open?: boolean | undefined;
  /** Abierto al montar (no controlado). */
  defaultOpen?: boolean | undefined;
  /** Se llama al abrir o cerrar (botón, Escape, click afuera, `close`). */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** El panel no se cierra con un click afuera (panel de herramientas que se usa junto a la pantalla). */
  keepOpen?: boolean | undefined;
};

/** Botón flotante: único o speed-dial; arrastrable con clamp al viewport; cierra al click afuera / Escape. */
export const KapiFab = ({
  actions = [],
  icon,
  label: labelProp,
  labels,
  classNames,
  onClick,
  position = "bottom-end",
  draggable = false,
  panel,
  panelTitle,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  keepOpen = false,
  className,
  style: styleProp,
  id,
  ref
}: KapiFabProps) => {
  const tx = useLabels("fab", DEFAULT_FAB_LABELS, labels);
  const label = labelProp ?? tx.action;
  const openControlled = openProp !== undefined;
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const open = openControlled ? openProp : innerOpen;
  const openRef = useRef(open);
  openRef.current = open;
  const setOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const value = typeof next === "function" ? next(openRef.current) : next;
      if (value === openRef.current) return;
      if (!openControlled) setInnerOpen(value);
      onOpenChange?.(value);
    },
    [openControlled, onOpenChange]
  );
  const hasPanel = panel !== undefined && panel !== null && panel !== false;
  const mainRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [pos, setPos] = useState<FabPosition | null>(null);
  const [dragging, setDragging] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const wrapRefs = useMergedRefs(wrapRef, ref);
  const dragged = useRef(false);
  // Dónde lo soltó la persona: vuelve ahí cuando la ventana o el teclado le devuelven el lugar.
  const dropped = useRef<FabPosition | null>(null);
  const root = useKapiRoot();
  const providerDir = useKapiDir();
  const speed = !hasPanel && actions.length > 0;

  const clampNow = useCallback(
    (p: FabPosition): FabPosition => {
      const el = wrapRef.current;
      if (!el) return p;
      const r = el.getBoundingClientRect();
      // Sólo con el panel abierto le cede lugar al teclado del celular; cerrado, se queda donde está.
      const viewport = open && hasPanel ? placementViewport(el) : layoutViewport(el);
      return clampFabPosition(p, { width: r.width, height: r.height }, viewport);
    },
    [open, hasPanel]
  );

  // Cerrar el speed-dial o el panel al click afuera (salvo `keepOpen`) o con Escape.
  const onLayerKeyDown = useDismiss(open, {
    zones: [wrapRef],
    outside: !(hasPanel && keepOpen),
    onDismiss: (reason) => {
      // Con el foco adentro, Escape lo devuelve al botón (si no, quedaría en un nodo que se desmonta).
      const inside =
        reason === "escape" && (wrapRef.current?.contains(activeElementOf(wrapRef.current)) ?? false);
      setOpen(false);
      if (inside) mainRef.current?.focus();
    }
  });

  useEffect(() => {
    const el = panelRef.current;
    return open && hasPanel && el ? trackKeyboard(el) : undefined;
  }, [open, hasPanel]);

  // Al abrir el panel, el foco va a su primer control (o al panel mismo).
  useEffect(() => {
    if (!open || !hasPanel) return;
    const el = panelRef.current;
    const first = el?.querySelector<HTMLElement>(
      "[data-slot='fab-panel-body'] :is(input, select, textarea, button, [href], [tabindex]:not([tabindex='-1']))"
    );
    (first ?? el)?.focus();
  }, [open, hasPanel]);

  // Arrastrado, el panel abre hacia donde haya más lugar: se mide el contenedor después de moverlo
  // (antes del paint), nunca durante el render.
  const [dragPlacement, setDragPlacement] = useState<FabPanelPlacement | null>(null);
  const measurePlacement = useCallback((moved: boolean) => {
    const el = wrapRef.current;
    const next = moved && el ? fabPanelPlacement(el.getBoundingClientRect(), placementViewport(el)) : null;
    setDragPlacement(next); // mismo string → React no re-renderiza
  }, []);
  useLayoutEffect(() => {
    measurePlacement(pos !== null);
  }, [pos, open, root, measurePlacement]);

  // Si la ventana cambia, reacomodar el FAB movido y volver a elegir el lado del panel (un cálculo
  // por frame; sin cambio, sin re-render).
  const moved = pos !== null;
  useEffect(() => {
    if (!moved) return undefined;
    const view = winOf(wrapRef.current);
    return onViewportChange(
      () => {
        setPos((p) => {
          if (!p) return p;
          const next = clampNow(dropped.current ?? p);
          return next.x === p.x && next.y === p.y ? p : next;
        });
        measurePlacement(true);
      },
      view ? { target: view } : {}
    );
  }, [moved, clampNow, measurePlacement]);

  const onDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!draggable || e.button !== 0 || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const start = { mx: e.clientX, my: e.clientY, x: rect.left, y: rect.top, moved: false };
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - start.mx;
      const dy = ev.clientY - start.my;
      if (isDragMove(dx, dy)) start.moved = true;
      if (start.moved) {
        setDragging(true);
        dropped.current = clampNow({ x: start.x + dx, y: start.y + dy });
        setPos(dropped.current);
      }
    };
    // La ventana del FAB (la del iframe, si vive en uno): ahí llegan los pointermove del arrastre.
    const view = winOf(wrapRef.current) ?? window;
    const onUp = () => {
      view.removeEventListener("pointermove", onMove);
      view.removeEventListener("pointerup", onUp);
      view.removeEventListener("pointercancel", onUp);
      dragged.current = start.moved;
      setDragging(false);
      setTimeout(() => {
        dragged.current = false;
      }, 0);
    };
    view.addEventListener("pointermove", onMove);
    view.addEventListener("pointerup", onUp);
    view.addEventListener("pointercancel", onUp);
  };

  const mainClick = () => {
    if (dragged.current) return;
    if (speed || hasPanel) setOpen((o) => !o);
    else onClick?.();
  };
  const close = () => {
    setOpen(false);
    mainRef.current?.focus();
  };

  if (!root) return null;

  // El rincón se dibuja con su clase lógica (`inset-inline-*`); el físico dice hacia dónde abre el panel.
  const textDir = resolveDirection(root, providerDir);
  const corner = resolveFabCorner(position, textDir);
  // Rincón físico en RTL: el FAB se arma en un marco LTR (igual que en LTR) y el texto conserva el RTL.
  const ltrFrame = textDir === "rtl" && corner.frame === "ltr";
  const textDirAttr = ltrFrame ? ({ dir: "rtl" } as const) : {};
  // Sin arrastrar, el panel sale del rincón de `position`; arrastrado, hacia donde haya más lugar.
  const placement = (pos && dragPlacement) || PANEL_FROM_CORNER[corner.physical];

  const style = pos ? { ...styleProp, left: pos.x, top: pos.y, right: "auto", bottom: "auto" } : styleProp;
  const cls = [
    `kapi-fab-wrap--${corner.logical}`,
    // La clase física del rincón (`--br`…) queda como gancho y para el origen del speed-dial.
    `kapi-fab-wrap--${corner.physical}`,
    draggable && "is-draggable",
    dragging && "is-dragging",
    className
  ];

  return createPortal(
    <div
      ref={wrapRefs}
      id={id}
      {...slot(FAB_SLOTS, "root", classNames, ...cls)}
      style={style}
      {...(ltrFrame ? { dir: "ltr" } : {})}
      onKeyDown={onLayerKeyDown}
    >
      {hasPanel && open && (
        <div
          ref={panelRef}
          role="dialog"
          tabIndex={-1}
          {...slot(FAB_SLOTS, "panel", classNames, `kapi-fab-panel--${placement}`)}
          {...textDirAttr}
          {...(panelTitle != null ? { "aria-labelledby": titleId } : { "aria-label": label })}
        >
          {panelTitle != null && (
            <div {...slot(FAB_SLOTS, "panelHead", classNames)}>
              <span id={titleId} {...slot(FAB_SLOTS, "panelTitle", classNames)}>
                {panelTitle}
              </span>
              <button
                type="button"
                {...slot(FAB_SLOTS, "panelClose", classNames)}
                aria-label={tx.close}
                onClick={close}
              >
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>
          )}
          <div {...slot(FAB_SLOTS, "panelBody", classNames)}>
            {typeof panel === "function" ? panel({ close }) : panel}
          </div>
        </div>
      )}
      {speed && (
        <div {...slot(FAB_SLOTS, "actions", classNames, open && "is-open")}>
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              {...slot(FAB_SLOTS, "action", classNames)}
              tabIndex={open ? 0 : -1}
              onClick={() => {
                a.onClick?.();
                setOpen(false);
              }}
            >
              <span {...slot(FAB_SLOTS, "actionLabel", classNames)} {...textDirAttr}>
                {a.label}
              </span>
              <span {...slot(FAB_SLOTS, "actionButton", classNames)}>{a.icon}</span>
            </button>
          ))}
        </div>
      )}
      <button
        ref={mainRef}
        type="button"
        {...slot(FAB_SLOTS, "main", classNames)}
        onPointerDown={onDown}
        onClick={mainClick}
        aria-label={label}
        aria-haspopup={hasPanel ? "dialog" : undefined}
        aria-expanded={speed || hasPanel ? open : undefined}
      >
        <span {...slot(FAB_SLOTS, "mainIcon", classNames, speed && open && "is-open")}>
          {icon ?? <Plus size={24} strokeWidth={2.4} />}
        </span>
      </button>
    </div>,
    root
  );
};
