import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import { makeChecks, type AccessChecks, type AccessSnapshot, type Permission } from "./core";

/**
 * EL PUERTO. Cada proyecto implementa de dónde salen los permisos del usuario actual.
 * En UCU devuelve lo que trae el IAM; en otro trabajo, otra fuente. El motor no cambia.
 */
export type AccessResolver = () => AccessSnapshot | Promise<AccessSnapshot>;

export type AccessState = AccessChecks & {
  /** false hasta que el resolver respondió por primera vez. */
  ready: boolean;
  permissions: ReadonlySet<Permission>;
  roles: ReadonlySet<string>;
  /** Vuelve a pedir los permisos (p. ej. tras cambiar de usuario). */
  reload: () => void;
};

const AccessContext = createContext<AccessState | null>(null);
const EMPTY: AccessSnapshot = { permissions: [], roles: [] };

/** Enchufá tu resolver una vez, arriba del árbol. Todo lo de abajo ya sabe chequear permisos. */
export function PermissionProvider({ resolve, children }: { resolve: AccessResolver; children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<AccessSnapshot | null>(null);

  const load = useCallback(() => {
    let alive = true;
    void Promise.resolve(resolve()).then((s) => {
      if (alive) setSnapshot(s);
    });
    return () => {
      alive = false;
    };
  }, [resolve]);

  useEffect(() => load(), [load]);

  const state = useMemo<AccessState>(() => {
    const snap = snapshot ?? EMPTY;
    return {
      ready: snapshot !== null,
      ...makeChecks(snap),
      permissions: snap.permissions instanceof Set ? snap.permissions : new Set(snap.permissions),
      roles: new Set(snap.roles ?? []),
      reload: () => void load()
    };
  }, [snapshot, load]);

  return <AccessContext.Provider value={state}>{children}</AccessContext.Provider>;
}

/** Acceso crudo al estado (can/canAny/hasRole/ready/reload). */
export const useAccess = (): AccessState => {
  const ctx = useContext(AccessContext);
  if (!ctx) throw new Error("useAccess() debe usarse dentro de <PermissionProvider>");
  return ctx;
};

/** Atajo booleano para un permiso puntual. */
export const useCan = (perm: Permission): boolean => useAccess().can(perm);
