// Lógica pura de acceso (sin React): se testea acá, no en los componentes.

/** Un permiso es un string opaco ("matricula:write"). El motor NO lo interpreta: solo compara. */
export type Permission = string;

/** Lo que tu app sabe del usuario actual para decidir acceso. Lo provee el adaptador de cada proyecto. */
export type AccessSnapshot = {
  permissions: Iterable<Permission>;
  roles?: Iterable<string>;
};

/** Las funciones de chequeo que consume toda la librería. */
export type AccessChecks = {
  can: (perm: Permission) => boolean;
  canAny: (perms: ReadonlyArray<Permission>) => boolean;
  canAll: (perms: ReadonlyArray<Permission>) => boolean;
  hasRole: (role: string) => boolean;
};

const asSet = <T>(it: Iterable<T> | undefined): Set<T> => (it instanceof Set ? it : new Set(it ?? []));

/**
 * Construye los chequeos a partir de los permisos/roles del usuario.
 * Soporta comodín por prefijo en cualquier nivel: "reportes:*" habilita "reportes:admin" y
 * "reportes:admin:export"; "reportes:admin:*" habilita "reportes:admin:export" pero no "reportes:ver".
 * Un comodín nunca habilita su propio prefijo ("reportes:*" no habilita "reportes") y NO existe un
 * "*" pelado que conceda todo: es un string opaco más, que solo coincide consigo mismo.
 * Es pura y sin estado: misma entrada, misma salida. Testeable sin React.
 */
export const makeChecks = (snapshot: AccessSnapshot): AccessChecks => {
  const permissions = asSet(snapshot.permissions);
  const roles = asSet(snapshot.roles);
  const can = (perm: Permission): boolean => {
    if (permissions.has(perm)) return true;
    // Recorre cada prefijo de derecha a izquierda: "a:b:c" prueba "a:b:*" y después "a:*".
    for (let i = perm.lastIndexOf(":"); i > 0; i = perm.lastIndexOf(":", i - 1)) {
      if (permissions.has(`${perm.slice(0, i)}:*`)) return true;
    }
    return false;
  };
  return {
    can,
    canAny: (perms) => perms.some(can),
    canAll: (perms) => perms.every(can),
    hasRole: (role) => roles.has(role)
  };
};
