export type CapyBreadcrumbItemKind = "link" | "text" | "current";

/**
 * Rol de cada ítem: el último es la ubicación actual; los anteriores con
 * `onClick` son botones; el resto es texto plano.
 */
export const breadcrumbKinds = (items: ReadonlyArray<{ onClick?: () => void }>): CapyBreadcrumbItemKind[] =>
  items.map((it, i) => (i === items.length - 1 ? "current" : it.onClick ? "link" : "text"));
