// Lógica pura de acceso (sin React): se testea acá, no en los componentes.

/** Un permiso es un string opaco ("matricula:write"). El motor NO lo interpreta: solo compara. */
export type Permission = string;

/** Lo que tu app sabe del usuario actual para decidir acceso. Lo provee el adaptador de cada proyecto. */
export type AccessSnapshot = {
  permissions: Iterable<Permission>;
  roles?: Iterable<string>;
  /**
   * Decisión YA RESUELTA, para cuando el permiso no se evalúa acá sino que alguien más lo contestó.
   *
   * Existe porque hay dos arquitecturas válidas y la librería no tiene por qué elegir una:
   *
   * - **Evaluar**: el adaptador entrega la lista de permisos y `makeChecks` resuelve los comodines.
   *   Es el default y no hace falta tocar nada.
   * - **Consultar**: el backend resuelve y manda un mapa de booleanos. Volver a aplicar comodines
   *   sobre eso sería evaluar dos veces la misma pregunta, con dos motores que pueden divergir.
   *
   * Devolver `true`/`false` zanja la pregunta. Devolver `undefined` es «no tengo opinión» y la
   * decisión sigue por el camino normal (exacto y después comodines), así se pueden mezclar: un
   * mapa resuelto para lo que el backend conoce y evaluación local para el resto.
   *
   * `fromResolvedMap` arma uno a partir de un mapa, con la trampa del `undefined` ya tapada.
   */
  decide?: ((perm: Permission) => boolean | undefined) | undefined;
};

/**
 * Un `decide` a partir de un mapa de booleanos ya resuelto por el backend.
 *
 * La trampa que tapa, y que es la razón de que esto exista en la librería y no en cada adaptador:
 * una clave ausente da `undefined`, que leído como `false` **esconde el control para todos, sin
 * ningún 403 que lo explique**. No es hipotético: es el modo de fallar de un sistema de permisos
 * resuelto en el servidor, y se diagnostica muy mal porque no hay error, sólo algo que no está.
 *
 * Por eso una clave desconocida NO se responde `false`: se devuelve `undefined` —o sea, «preguntale
 * a otro»— y se avisa por `onUnknown`, que es donde conviene poner un `console.warn` en desarrollo.
 * Si de verdad querés que lo desconocido se niegue, pasá `closed: true` y queda escrito que fue
 * una decisión y no un descuido.
 */
export const fromResolvedMap = (
  map: Readonly<Record<string, boolean>> | undefined | null,
  {
    onUnknown,
    closed = false
  }: {
    onUnknown?: ((perm: Permission) => void) | undefined;
    closed?: boolean | undefined;
  } = {}
): ((perm: Permission) => boolean | undefined) => {
  return (perm) => {
    // Sin mapa todavía (o la carga falló) no hay nada resuelto: que decida el camino normal.
    if (!map) return closed ? false : undefined;
    if (Object.prototype.hasOwnProperty.call(map, perm)) return map[perm] === true;
    onUnknown?.(perm);
    return closed ? false : undefined;
  };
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
 * Si el snapshot trae `decide`, se le pregunta primero: lo que conteste `true`/`false` zanja el
 * permiso sin evaluar comodines. `undefined` sigue por el camino normal.
 * Es pura y sin estado: misma entrada, misma salida (si `decide` lo es). Testeable sin React.
 */
export const makeChecks = (snapshot: AccessSnapshot): AccessChecks => {
  const permissions = asSet(snapshot.permissions);
  const roles = asSet(snapshot.roles);
  const decide = snapshot.decide;
  const can = (perm: Permission): boolean => {
    // La decisión resuelta gana: si alguien ya contestó, no se vuelve a evaluar lo mismo acá.
    if (decide) {
      const resuelto = decide(perm);
      if (resuelto !== undefined) return resuelto;
    }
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
