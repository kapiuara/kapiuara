import { useContext, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { exceedsDragThreshold, isDoubleRightClick, isInteractiveTarget, scrollableAxes } from "./rightClick";
import { winOf } from "./ownerDocument";
import { DragScrollTriggerContext } from "./dragScrollPreference";
import { useScrollEdges } from "./useScrollEdges";
import {
  BUTTON_PRIMARY,
  exceedsPrimaryThreshold,
  hasOverflow,
  isDragScrollInert,
  isOutsideClientArea,
  isOwnDragTarget,
  resolveDragScrollTrigger,
  showsGrabCursor,
  startsPrimaryGesture,
  triggerAllowsButton,
  type KapiDragScrollTrigger
} from "./dragScrollLogic";

export type UseDragScrollOptions = {
  /**
   * Botón que dispara el arrastre: `"primary"` (izquierdo), `"secondary"` (derecho) o `"both"`.
   * Sin valor manda el de la raíz (`KapiRoot` `dragScrollTrigger`) y, sin raíz que lo fije,
   * `"secondary"`. Con el primario: umbral de 5px (hasta ahí la selección de texto es normal), no
   * arranca sobre un interactivo ni sobre algo con arrastre propio, y se traga el click que cierra el
   * gesto. Si incluye el primario y hay desborde real, el área muestra `cursor: grab`.
   */
  trigger?: KapiDragScrollTrigger | undefined;
  /**
   * Área de ADHESIÓN: sin `trigger` propio ni de la raíz no hace nada (no arrastra ni suprime el menú
   * del click derecho). Es lo que usan las áreas que no tenían el gesto (el marco, `KapiScrollArea`),
   * para que cablearlas no cambie lo que ya andaba. @default false
   */
  optIn?: boolean | undefined;
  /** Se dispara con DOBLE click derecho (sin arrastrar): abrir un menú custom ahí. */
  onMenu?: ((x: number, y: number) => void) | undefined;
  /**
   * Click derecho SIMPLE (sin arrastrar) dentro de una zona del área, p. ej. el encabezado de una
   * tabla: `onMenu` recibe el elemento más cercano que cumple `selector` y la posición. Si el botón
   * sigue apretado (Linux dispara el menú al apretar) se espera a soltarlo y se descarta si hubo
   * arrastre. Fuera de la zona sigue valiendo el doble click derecho.
   */
  zoneMenu?: { selector: string; onMenu: (zone: Element, x: number, y: number) => void } | undefined;
};

/** Gestos ya tomados por un área: el `mousedown` llega a la de adentro primero y burbujea hacia afuera. */
const claimed = new WeakSet<Event>();

/**
 * Drag-to-scroll: mantené el botón del `trigger` y arrastrá para mover el scroll del elemento, en los
 * dos ejes que scrolleen. Por defecto es el CLICK SECUNDARIO (derecho) y el izquierdo queda libre; con
 * `"primary"`/`"both"` el izquierdo también arrastra (ver `UseDragScrollOptions.trigger`).
 * Con el secundario el menú nativo se suprime en el área y con doble click derecho se llama `onMenu`.
 * Devolvé el ref al contenedor scrolleable (`<div ref={ref} />`).
 */
export const useDragScroll = <T extends HTMLElement = HTMLDivElement>(
  options: UseDragScrollOptions = {}
): RefObject<T | null> => {
  const ref = useRef<T | null>(null);
  const optsRef = useRef(options);
  optsRef.current = options;
  const fromRoot = useContext(DragScrollTriggerContext);
  const trigger = resolveDragScrollTrigger(options.trigger, fromRoot);
  const inert = isDragScrollInert(options.optIn, options.trigger, fromRoot);
  const triggerRef = useRef(trigger);
  triggerRef.current = trigger;
  const inertRef = useRef(inert);
  inertRef.current = inert;

  // La manito promete el gesto sólo con desborde real, y el desborde cambia (filtros, resize): se
  // mide con `useScrollEdges`, la misma medida de «hay más contenido de este lado» del resto de la
  // librería, y sólo si el disparador incluye el primario (si no, no se paga la medición).
  const measure = !inert && trigger !== "secondary";
  const edgesX = useScrollEdges({ axis: "x", ref, enabled: measure });
  const edgesY = useScrollEdges({ axis: "y", ref, enabled: measure });
  const overflowX = hasOverflow(edgesX.edges);
  const overflowY = hasOverflow(edgesY.edges);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const grab = showsGrabCursor(
      inert ? "secondary" : trigger,
      { x: overflowX, y: overflowY },
      scrollableAxes(el)
    );
    el.classList.toggle("kapi-dragscroll", grab);
  }, [trigger, inert, overflowX, overflowY]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let down = false;
    let moved = false;
    /** Botón del gesto en curso (`MouseEvent#button`). */
    let button = 0;
    let startX = 0;
    let startY = 0;
    let sl = 0;
    let st = 0;
    // Ejes que scrollean, medidos una vez al apretar (getComputedStyle es caro en cada mousemove).
    let axes = { x: false, y: false };
    let lastMenu = 0;
    let pendingZone: { zone: Element; x: number; y: number } | null = null;
    let removeClickGuard: (() => void) | null = null;

    // La ventana del contenedor (la del iframe, si vive en uno) recibe el arrastre.
    const view = winOf(el) ?? window;

    /** Fin del gesto: `kapi-grabbing` (cursor y `user-select`) sale y todo vuelve a la hoja. */
    const finish = () => {
      down = false;
      el.classList.remove("kapi-grabbing");
      // Un click derecho posterior no es parte de este arrastre: `moved` sólo sobrevive al secundario,
      // que lo necesita para que el `contextmenu` que llega DESPUÉS de soltar sepa que hubo arrastre.
      if (button === BUTTON_PRIMARY) moved = false;
    };

    /**
     * Un arrastre con el primario termina en un `click` sobre algún ancestro común, que ordenaría una
     * columna o abriría la fila: se lo traga en captura, una sola vez. Si el navegador no lo emite (soltó
     * fuera), la guarda se retira sola al terminar la tarea para no tragar un click futuro de verdad.
     */
    const swallowNextClick = () => {
      removeClickGuard?.();
      const guard = (ev: Event) => {
        ev.stopPropagation();
        ev.preventDefault();
        removeClickGuard?.();
      };
      const timer = setTimeout(() => removeClickGuard?.(), 0);
      view.addEventListener("click", guard, true);
      removeClickGuard = () => {
        clearTimeout(timer);
        view.removeEventListener("click", guard, true);
        removeClickGuard = null;
      };
    };

    const onDown = (e: MouseEvent) => {
      if (inertRef.current || claimed.has(e)) return;
      const trig = triggerRef.current;
      if (!triggerAllowsButton(trig, e.button)) return;
      if (isInteractiveTarget(e.target)) return;
      const primary = e.button === BUTTON_PRIMARY;
      const measured = scrollableAxes(el);
      if (primary) {
        if (!startsPrimaryGesture(e) || isOwnDragTarget(e.target)) return;
        // Nada que scrollear: no se promete ni se pisa nada (la selección y el click siguen normales).
        if (!measured.x && !measured.y) return;
        // La barra de scroll nativa es del navegador: arrastrarla no es arrastrar el contenido.
        const box = el.getBoundingClientRect();
        if (
          isOutsideClientArea(
            e.clientX - box.left - el.clientLeft,
            e.clientY - box.top - el.clientTop,
            el.clientWidth,
            el.clientHeight
          )
        )
          return;
      } else {
        e.stopPropagation(); // el global (useGlobalRightClick) no debe duplicar este drag
      }
      // Un área anidada que ya tomó el gesto (una tabla dentro del marco) es la dueña: la de afuera no
      // arranca el suyo ni traga también el click.
      claimed.add(e);
      down = true;
      moved = false;
      button = e.button;
      startX = e.pageX;
      startY = e.pageY;
      sl = el.scrollLeft;
      st = el.scrollTop;
      axes = measured;
    };
    const onMove = (e: MouseEvent) => {
      if (!down) return;
      const dx = e.pageX - startX;
      const dy = e.pageY - startY;
      const primary = button === BUTTON_PRIMARY;
      if (!moved && (primary ? exceedsPrimaryThreshold(dx, dy) : exceedsDragThreshold(dx, dy))) {
        moved = true;
        el.classList.add("kapi-grabbing");
        if (primary) {
          // Ya es arrastre: se corta la selección de texto que el navegador empezó desde el primer píxel.
          view.getSelection()?.removeAllRanges();
        }
      }
      if (moved) {
        e.preventDefault();
        // Sólo los ejes que scrollean: `overflow-x: hidden` no impide asignar `scrollLeft`, y el autor dijo no.
        if (axes.x) el.scrollLeft = sl - dx;
        if (axes.y) el.scrollTop = st - dy;
      }
    };
    const onUp = () => {
      const pending = pendingZone;
      pendingZone = null;
      if (pending && !moved) optsRef.current.zoneMenu?.onMenu(pending.zone, pending.x, pending.y);
      if (down && moved && button === BUTTON_PRIMARY) swallowNextClick();
      finish();
    };
    const onContext = (e: MouseEvent) => {
      // Con sólo el primario como disparador el menú nativo se queda, salvo que el área lo reemplace.
      if (inertRef.current) return;
      if (triggerRef.current === "primary" && !optsRef.current.onMenu && !optsRef.current.zoneMenu) return;
      e.preventDefault(); // siempre suprimimos el menú nativo acá
      e.stopPropagation();
      if (moved) {
        moved = false;
        lastMenu = 0;
        return;
      }
      const zoneMenu = optsRef.current.zoneMenu;
      const zone = zoneMenu && e.target instanceof Element ? e.target.closest(zoneMenu.selector) : null;
      if (zoneMenu && zone && el.contains(zone)) {
        lastMenu = 0;
        if (down) pendingZone = { zone, x: e.clientX, y: e.clientY };
        else zoneMenu.onMenu(zone, e.clientX, e.clientY);
        return;
      }
      const now = Date.now();
      if (isDoubleRightClick(now, lastMenu)) {
        optsRef.current.onMenu?.(e.clientX, e.clientY);
        lastMenu = 0;
      } else {
        lastMenu = now;
      }
    };

    el.addEventListener("mousedown", onDown);
    view.addEventListener("mousemove", onMove);
    view.addEventListener("mouseup", onUp);
    el.addEventListener("contextmenu", onContext);
    return () => {
      el.removeEventListener("mousedown", onDown);
      view.removeEventListener("mousemove", onMove);
      view.removeEventListener("mouseup", onUp);
      el.removeEventListener("contextmenu", onContext);
      removeClickGuard?.();
      if (down) finish();
    };
  }, []);

  return ref;
};
