import type { ReactNode } from "react";
import { useAccess, type AccessState } from "./context";
import type { Permission } from "./core";

/** Regla declarativa: uno de `do` / `any` / `all` / `role`. Sin ninguno = siempre permitido. */
export type AccessRule = {
  do?: Permission;
  any?: ReadonlyArray<Permission>;
  all?: ReadonlyArray<Permission>;
  role?: string;
};

const check = (a: AccessState, r: AccessRule): boolean =>
  r.do ? a.can(r.do) : r.any ? a.canAny(r.any) : r.all ? a.canAll(r.all) : r.role ? a.hasRole(r.role) : true;

/**
 * Muestra `children` solo si el usuario cumple la regla; si no, `fallback` (o nada).
 * OJO: esto es UX (esconder lo que no podés usar), NO seguridad. El backend SIEMPRE valida.
 *   <Can do="matricula:write"><BotonMatricular /></Can>
 */
export function Can({
  children,
  fallback = null,
  ...rule
}: AccessRule & { children: ReactNode; fallback?: ReactNode }) {
  return <>{check(useAccess(), rule) ? children : fallback}</>;
}

/**
 * Guard de ruta: espera a que el resolver responda (`loading`) y recién ahí decide.
 * Pensado para envolver una página entera.
 */
export function RequirePermission({
  children,
  fallback = null,
  loading = null,
  ...rule
}: AccessRule & { children: ReactNode; fallback?: ReactNode; loading?: ReactNode }) {
  const a = useAccess();
  if (!a.ready) return <>{loading}</>;
  return <>{check(a, rule) ? children : fallback}</>;
}
