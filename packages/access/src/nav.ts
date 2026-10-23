import type { AccessChecks, Permission } from "./core";

/**
 * Ítem de navegación con su requisito de permiso. `anyOf` = basta con uno. Sin requisito = visible siempre.
 * `meta` lleva lo propio de cada app (ícono, ruta, badge…) con su tipo: `NavItem<{ href: string }>`.
 */
export type NavItem<TMeta = unknown> = {
  key: string;
  label: string;
  perm?: Permission;
  anyOf?: ReadonlyArray<Permission>;
  meta?: TMeta;
  children?: ReadonlyArray<NavItem<TMeta>>;
};

const allowed = <TMeta>(item: NavItem<TMeta>, can: AccessChecks["can"]): boolean =>
  item.perm ? can(item.perm) : item.anyOf ? item.anyOf.some(can) : true;

/**
 * El "layout de permisos": filtra el árbol de navegación dejando solo lo que el usuario puede ver.
 * Un contenedor sin requisito propio se oculta si no le queda ningún hijo visible.
 * Conserva `meta` (y cualquier otro campo) tal cual, con su tipo.
 * Es pura: alimenta el rail/sidebar de @kapiuara/ui (KapiuaraRail/KapiuaraShell) sin acoplarse a él.
 */
export const filterNav = <TMeta = unknown>(
  items: ReadonlyArray<NavItem<TMeta>>,
  can: AccessChecks["can"]
): NavItem<TMeta>[] => {
  const out: NavItem<TMeta>[] = [];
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
