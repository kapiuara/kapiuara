import type { KeyboardEvent, ReactNode, RefObject } from "react";
import { resolveKapiRoot } from "../../hooks/kapiRoot";
import { directionOf } from "../../hooks/directionLogic";
import { usePlacement } from "../../hooks/usePlacement";
import type { KapiPopoverRect } from "../overlays/popoverLogic";
import { KapiOverlayPortal } from "../overlays/overlayPortal";
import type { KapiSlotAttrs } from "../slotsLogic";

/** Opciones del motor para el calendario de los date pickers: abajo; arriba si no entra; siempre en pantalla. */
export const DATE_POP_PLACEMENT = {
  side: "bottom",
  align: "start",
  offset: 6,
  flip: "auto",
  shift: "both"
} as const;

const FOCUSABLE = 'button:not(:disabled):not([tabindex="-1"]), [tabindex="0"]';
const focusables = (el: HTMLElement | null) => [...(el?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];

/** Tab desde el botón del campo entra al calendario abierto, que en el DOM está en otro lado. */
export const tabIntoCalendar = (
  event: KeyboardEvent<HTMLElement>,
  popRef: RefObject<HTMLElement | null>
): void => {
  if (event.key !== "Tab" || event.shiftKey) return;
  const first = focusables(popRef.current)[0];
  if (!first) return;
  event.preventDefault();
  first.focus();
};

/**
 * Contra qué se ubica el calendario: el campo y, si está mal, también su mensaje de abajo, para no taparlo. El
 * mensaje cuenta sólo al abrir: si aparece con el calendario abierto, moverlo haría errar el clic en un día.
 */
const popAnchor = (field: HTMLElement | null): KapiPopoverRect | null => {
  if (!field) return null;
  const { top, bottom, left, right, width } = field.getBoundingClientRect();
  const input = field.querySelector('input[aria-invalid="true"]');
  const owner = field.closest(".kapi-field") ?? field.parentElement;
  const ids = input?.getAttribute("aria-describedby")?.split(/\s+/) ?? [];
  const bottoms = [...(owner?.querySelectorAll("[id]") ?? [])]
    .filter((el) => ids.includes(el.id))
    .map((el) => el.getBoundingClientRect().bottom);
  const end = Math.max(bottom, ...bottoms);
  return { top, bottom: end, left, right, width, height: end - top };
};

type DatePopoverProps = {
  open: boolean;
  /** El campo: ancla del calendario y de dónde sale la raíz del portal. */
  fieldRef: RefObject<HTMLElement | null>;
  popRef: RefObject<HTMLDivElement | null>;
  attrs: KapiSlotAttrs;
  /** Cierra y devuelve el foco al campo. */
  onEscape: () => void;
  /** Tab después del último control: cierra sin mover el foco. */
  onTabOut: () => void;
  children: ReactNode;
};

/**
 * El calendario flotante de `KapiDatePicker` y `KapiDateRangePicker`. Va en un portal con `position: fixed`
 * (dentro del `<dialog>` si hay uno), así no lo recorta el `overflow` de una tabla, un modal o un panel.
 * No se oculta mientras se mide: el foco entra al abrir y un elemento oculto no puede recibirlo.
 */
export const DatePopover = ({
  open,
  fieldRef,
  popRef,
  attrs,
  onEscape,
  onTabOut,
  children
}: DatePopoverProps) => {
  const { placement, style } = usePlacement({
    open,
    anchor: () => popAnchor(fieldRef.current),
    dir: directionOf(fieldRef.current),
    floatingRef: popRef,
    ...DATE_POP_PLACEMENT,
    hideUntilPlaced: false
  });
  if (!open) return null;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onEscape();
      return;
    }
    if (event.key !== "Tab") return;
    /* En el DOM el calendario queda al final de la raíz, pero se recorre como si siguiera al botón del campo:
       al salir por una punta el foco pasa por ese botón. Hacia adelante, el Tab nativo sigue desde ahí con el
       calendario ya cerrado: abierto, si el campo es lo último de la raíz, volvía a entrar en él. */
    const list = focusables(popRef.current);
    const edge = event.shiftKey ? list[0] : list[list.length - 1];
    if (event.target !== edge) return;
    if (event.shiftKey) event.preventDefault();
    else onTabOut();
    fieldRef.current?.querySelector<HTMLElement>(".kapi-dp__toggle")?.focus();
  };

  return (
    <KapiOverlayPortal root={resolveKapiRoot(fieldRef.current)}>
      <div
        ref={popRef}
        {...attrs}
        data-side={placement?.side ?? "bottom"}
        style={style}
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
    </KapiOverlayPortal>
  );
};
