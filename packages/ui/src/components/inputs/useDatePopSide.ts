import type { RefObject } from "react";
import { usePlacement } from "../../hooks/usePlacement";

/** Opciones del motor para el popover (inline) de los date pickers: abajo; arriba si no entra. */
export const DATE_POP_PLACEMENT = {
  side: "bottom",
  align: "start",
  offset: 6,
  flip: "auto",
  shift: false
} as const;

/**
 * Lado del popover inline de KapiuaraDatePicker / KapiuaraDateRangePicker según el motor único: mide el campo
 * y el popover, se reubica con scroll/resize/tamaño. Sólo decide el lado (el CSS posiciona con
 * `kapiuara-dp__pop--up`); no lo oculta mientras mide porque el foco entra al calendario al abrir.
 */
export const useDatePopSide = (
  open: boolean,
  fieldRef: RefObject<HTMLElement | null>,
  popRef: RefObject<HTMLElement | null>
): "top" | "bottom" => {
  const { placement } = usePlacement({
    open,
    anchor: fieldRef,
    floatingRef: popRef,
    ...DATE_POP_PLACEMENT,
    hideUntilPlaced: false
  });
  return placement?.side === "top" ? "top" : "bottom";
};
