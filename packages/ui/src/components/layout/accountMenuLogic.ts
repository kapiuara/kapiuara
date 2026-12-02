// Lógica pura de KapiAccountMenu: dónde aparece el menú y con qué opciones del motor `placePopover`.

/**
 * Dónde aparece el menú de cuenta: anclado a su disparador (`"trigger"`), en la posición fija junto
 * al rail (`"rail"`) o según dónde esté el disparador (`"auto"`).
 */
export type KapiAccountMenuPlacement = "auto" | "trigger" | "rail";

/** Selector del rail: un disparador adentro conserva la posición fija junto al rail. */
export const ACCOUNT_MENU_RAIL_SELECTOR = ".kapi-rail";

/**
 * Opciones del motor para el menú anclado: debajo del disparador, alineado al borde que tenga lugar
 * (el disparador suele ir a la derecha de una barra), con flip y acotado al viewport en los dos ejes.
 */
export const ACCOUNT_MENU_PLACEMENT = {
  side: "bottom",
  align: "auto",
  offset: 6,
  margin: 8,
  flip: "auto",
  shift: "both"
} as const;

/** Tamaño provisorio hasta medir el menú (el ancho es el del CSS; el alto, el del menú completo). */
export const ACCOUNT_MENU_ESTIMATE = { width: 290, height: 360 } as const;

/**
 * Resuelve `placement`: sin disparador no hay ancla (`"rail"`); `"auto"` se ancla salvo que el
 * disparador viva dentro de un rail.
 */
export const resolveAccountMenuPlacement = (
  placement: KapiAccountMenuPlacement,
  trigger: Pick<Element, "closest"> | null
): "trigger" | "rail" => {
  if (!trigger || placement === "rail") return "rail";
  if (placement === "trigger") return "trigger";
  return trigger.closest(ACCOUNT_MENU_RAIL_SELECTOR) ? "rail" : "trigger";
};
