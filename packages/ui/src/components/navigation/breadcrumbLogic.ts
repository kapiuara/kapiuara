export type KapiBreadcrumbItemKind = "link" | "text" | "current";

/**
 * Rol de cada ítem: el último es la ubicación actual; los anteriores con
 * `onClick`, `href` o `render` son enlaces (una miga ES un enlace); el resto es texto plano.
 */
export const breadcrumbKinds = (
  items: ReadonlyArray<{ onClick?: unknown; href?: string | undefined; render?: unknown }>
): KapiBreadcrumbItemKind[] =>
  items.map((it, i) =>
    i === items.length - 1
      ? "current"
      : it.onClick || it.href !== undefined || it.render !== undefined
        ? "link"
        : "text"
  );
