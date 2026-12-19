import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject
} from "react";
import { createPortal } from "react-dom";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { dropIndex } from "./fieldDragLogic";

/** El arrastre empieza al pasar esta distancia (px): antes es un click. */
const START_DISTANCE = 5;

/** Lo que se arrastra: un campo y la zona de la que sale (`null`, del panel de campos). */
export type DraggedField = {
  key: string;
  label: string;
  zone: string | null;
  kind?: "dimension" | "measure" | undefined;
};
type DropTarget = { zone: string; index: number };

type Options = {
  /** Adentro se buscan las zonas (`data-field-zone`) y sus chips (`data-field-key`). */
  rootRef: RefObject<HTMLElement | null>;
  canDrop: (field: DraggedField, zone: string) => boolean;
  onDrop: (field: DraggedField, zone: string, index: number) => void;
};

/**
 * Arrastrar campos entre zonas con el puntero, sin librería de orden. Con el mouse se arrastra desde
 * cualquier parte del chip; con el dedo sólo desde el asa (`data-field-grip`), para que el resto siga
 * scrolleando la página. El teclado no pasa por acá: cada chip ofrece lo mismo en su menú.
 */
export function useFieldDrag({ rootRef, canDrop, onDrop }: Options) {
  const [dragged, setDragged] = useState<DraggedField | null>(null);
  const [target, setTarget] = useState<DropTarget | null>(null);
  const ghostRef = useRef<HTMLSpanElement>(null);
  const point = useRef({ x: 0, y: 0 });
  const stop = useRef<(() => void) | null>(null);
  const latest = useRef({ canDrop, onDrop });
  latest.current = { canDrop, onDrop };
  useEffect(() => () => stop.current?.(), []);

  const locate = useCallback(
    (field: DraggedField, x: number, y: number): DropTarget | null => {
      const zone = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-field-zone]");
      const name = zone?.dataset.fieldZone;
      if (!zone || !name || !rootRef.current?.contains(zone)) return null;
      if (!latest.current.canDrop(field, name)) return null;
      const chips = [...zone.querySelectorAll<HTMLElement>("[data-field-key]")].filter(
        (chip) => chip.dataset.fieldKey !== field.key
      );
      const rtl = getComputedStyle(zone).direction === "rtl";
      return {
        zone: name,
        index: dropIndex(
          chips.map((chip) => chip.getBoundingClientRect()),
          { x, y },
          rtl
        )
      };
    },
    [rootRef]
  );

  const placeGhost = () => {
    const ghost = ghostRef.current;
    if (!ghost) return;
    ghost.style.left = `${point.current.x}px`;
    ghost.style.top = `${point.current.y}px`;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>, field: DraggedField) => {
    if (event.button !== 0 || stop.current) return;
    const origin = event.target as HTMLElement;
    if (event.pointerType === "touch" && !origin.closest("[data-field-grip]")) return;
    const start = { x: event.clientX, y: event.clientY };
    const { pointerId } = event;
    let active = false;
    let drop: DropTarget | null = null;

    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (!active) {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < START_DISTANCE) return;
        active = true;
        setDragged(field);
      }
      e.preventDefault();
      point.current = { x: e.clientX, y: e.clientY };
      placeGhost();
      const next = locate(field, e.clientX, e.clientY);
      if (next?.zone === drop?.zone && next?.index === drop?.index) return;
      drop = next;
      setTarget(next);
    };
    const finish = (commit: boolean) => {
      stop.current?.();
      if (!active) return;
      // El click que sigue a soltar sobre el propio chip abriría su menú.
      const swallow = (e: MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
      };
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
      if (commit && drop) latest.current.onDrop(field, drop.zone, drop.index);
    };
    const up = (e: PointerEvent) => e.pointerId === pointerId && finish(true);
    const cancel = (e: PointerEvent) => e.pointerId === pointerId && finish(false);
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !active) return;
      e.stopPropagation();
      finish(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key, true);
    stop.current = () => {
      stop.current = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key, true);
      setDragged(null);
      setTarget(null);
    };
  };

  /** Dónde va la marca de inserción en una zona, o `null`. */
  const dropAt = (zone: string): number | null => (target?.zone === zone ? target.index : null);

  const root = dragged ? resolveKapiRoot(rootRef.current) : null;
  const ghost: ReactNode =
    dragged && root
      ? createPortal(
          <span
            ref={ghostRef}
            className="kapi-fieldchip kapi-fieldchip--ghost"
            style={{ left: point.current.x, top: point.current.y }}
            aria-hidden="true"
          >
            {dragged.label}
          </span>,
          root
        )
      : null;

  return { dragged, dropAt, onPointerDown, ghost };
}
