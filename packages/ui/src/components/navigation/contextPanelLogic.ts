/** Lógica pura de CapyContextPanel (sin markup). */

export type ContextPanelSide = "left" | "right";

/** Estado efectivo: el controlado gana; si no hay, el interno. */
export const resolveCollapsed = (controlled: boolean | undefined, internal: boolean): boolean =>
  controlled ?? internal;

/** Clases del `<aside>`: conserva siempre `capy-ctxpanel--{side}` (el `order` no depende del estado). */
export const ctxPanelClasses = ({
  side = "left",
  collapsed = false,
  className
}: {
  side?: ContextPanelSide;
  collapsed?: boolean;
  className?: string;
}): string =>
  [
    "capy-ctxpanel",
    side === "right" ? "capy-ctxpanel--right" : "",
    collapsed ? "is-collapsed" : "",
    className ?? ""
  ]
    .filter(Boolean)
    .join(" ");

/** El panel ofrece plegar sólo si el consumidor pasó alguna de las props de plegado. */
export const canCollapse = ({
  collapsed,
  defaultCollapsed,
  onToggle,
  onCollapse
}: {
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onToggle?: unknown;
  onCollapse?: unknown;
}): boolean =>
  collapsed !== undefined ||
  defaultCollapsed !== undefined ||
  onToggle !== undefined ||
  onCollapse !== undefined;
