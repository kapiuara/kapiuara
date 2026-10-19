import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  /**
   * false hasta que el resolver respondió por primera vez (bien o con error).
   * Si una carga falla (la inicial o un `reload`), `ready` igual pasa a true, se descarta el
   * snapshot anterior y los chequeos niegan todo (fail-closed: nunca quedan concedidos los
   * permisos de antes, p. ej. de otro usuario). Mirá `error` para distinguir "sin permisos"
   * de "no se pudieron cargar".
   */
  ready: boolean;
  /** Error de la última carga; vuelve a `null` cuando una carga sale bien. */
  error: unknown;
  permissions: ReadonlySet<Permission>;
  roles: ReadonlySet<string>;
  /** Vuelve a pedir los permisos (p. ej. tras cambiar de usuario). Gana siempre la última respuesta. */
  reload: () => void;
};

export type LoadResult = { ok: true; snapshot: AccessSnapshot } | { ok: false; error: unknown };

export type LatestLoader = {
  /** Lanza una carga. La promesa nunca rechaza: el error viaja en `onResult`. */
  load: (resolve: AccessResolver) => Promise<void>;
  /** Corta todo: ninguna carga en vuelo entrega resultado (p. ej. al desmontar). */
  dispose: () => void;
};

/**
 * Cargador "gana la última" (lógica pura, sin React): cada `load` toma un número de secuencia
 * y solo la respuesta de la carga más reciente llega a `onResult`. Así un `reload` lento que
 * responde tarde no pisa a uno más nuevo, y nada se aplica después de `dispose`.
 */
export function createLatestLoader(onResult: (r: LoadResult) => void): LatestLoader {
  let seq = 0;
  let disposed = false;

  const load = (resolve: AccessResolver): Promise<void> => {
    const id = ++seq;
    const isCurrent = () => !disposed && id === seq;
    let pending: Promise<AccessSnapshot>;
    try {
      pending = Promise.resolve(resolve());
    } catch (error) {
      pending = Promise.reject(error);
    }
    return pending.then(
      (snapshot) => {
        if (isCurrent()) onResult({ ok: true, snapshot });
      },
      (error: unknown) => {
        if (isCurrent()) onResult({ ok: false, error });
      }
    );
  };

  return {
    load,
    dispose: () => {
      disposed = true;
    }
  };
}

const AccessContext = createContext<AccessState | null>(null);
const EMPTY: AccessSnapshot = { permissions: [], roles: [] };

type LoadState = { settled: boolean; snapshot: AccessSnapshot | null; error: unknown };

/**
 * Enchufá tu resolver una vez, arriba del árbol. Todo lo de abajo ya sabe chequear permisos.
 * Pide los permisos al montar; `resolve` puede ser inline (se usa siempre el último, sin re-pedir
 * en cada render). Para cambiar de fuente llamá `reload()` o remontá con `key`.
 */
export function PermissionProvider({ resolve, children }: { resolve: AccessResolver; children: ReactNode }) {
  const [load, setLoad] = useState<LoadState>({ settled: false, snapshot: null, error: null });

  const resolveRef = useRef(resolve);
  resolveRef.current = resolve;
  const loaderRef = useRef<LatestLoader | null>(null);

  useEffect(() => {
    // Fail-closed: un error descarta el snapshot previo, así ningún chequeo concede por inercia.
    const loader = createLatestLoader((r) =>
      setLoad(
        r.ok
          ? { settled: true, snapshot: r.snapshot, error: null }
          : { settled: true, snapshot: null, error: r.error }
      )
    );
    loaderRef.current = loader;
    void loader.load(() => resolveRef.current());
    return () => {
      loader.dispose();
      if (loaderRef.current === loader) loaderRef.current = null;
    };
  }, []);

  const reload = useCallback(() => {
    void loaderRef.current?.load(() => resolveRef.current());
  }, []);

  const state = useMemo<AccessState>(() => {
    const snap = load.snapshot ?? EMPTY;
    return {
      ready: load.settled,
      error: load.error,
      ...makeChecks(snap),
      permissions: snap.permissions instanceof Set ? snap.permissions : new Set(snap.permissions),
      roles: new Set(snap.roles ?? []),
      reload
    };
  }, [load, reload]);

  return <AccessContext.Provider value={state}>{children}</AccessContext.Provider>;
}

/** Acceso crudo al estado (can/canAny/hasRole/ready/error/reload). */
export const useAccess = (): AccessState => {
  const ctx = useContext(AccessContext);
  if (!ctx) throw new Error("useAccess() debe usarse dentro de <PermissionProvider>");
  return ctx;
};

/** Atajo booleano para un permiso puntual. */
export const useCan = (perm: Permission): boolean => useAccess().can(perm);
