import type { AccessChecks, Permission } from "./core";

/** Ítem de navegación con su requisito de permiso. `anyOf` = basta con uno. Sin requisito = visible siempre. */
export type NavItem = {
  key: string;
  label: string;
  perm?: Permission;
  anyOf?: ReadonlyArray<Permission>;
  children?: ReadonlyArray<NavItem>;
};

const allowed = (item: NavItem, can: AccessChecks["can"]): boolean =>
  item.perm ? can(item.perm) : item.anyOf ? item.anyOf.some(can) : true;

/**
 * El "layout de permisos": filtra el árbol de navegación dejando solo lo que el usuario puede ver.
 * Un contenedor sin requisito propio se oculta si no le queda ningún hijo visible.
 * Es pura: alimenta el rail/sidebar de @capy/ui (CapyRail/CapyShell) sin acoplarse a él.
 */
export const filterNav = (items: ReadonlyArray<NavItem>, can: AccessChecks["can"]): NavItem[] => {
  const out: NavItem[] = [];
  for (const item of items) {
    if (!allowed(item, can)) continue;
    if (item.children) {
      const children = filterNav(item.children, can);
      // contenedor puro (sin permiso propio) que se quedó sin hijos visibles: se oculta
      if (children.length === 0 && !item.perm && !item.anyOf) continue;
      out.push({ ...item, children });
    } else {
      out.push(item);
    }
  }
  return out;
};
