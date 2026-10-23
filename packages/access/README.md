# @kapiuara/access

Motor de permisos **headless** y reutilizable. Define el _puerto_; cada proyecto enchufa su _adaptador_.
No conoce ningún negocio: no sabe qué es UCU, ni de dónde salen los permisos. Vos se los das.

## Idea en 10 segundos

- **Mecanismo** (reutilizable, acá): `can / canAny / canAll / hasRole`, `<Can>`, guard de ruta, filtro de navegación.
- **Política** (de cada proyecto, NO acá): los permisos reales y de dónde vienen → los pasás por `resolve`.

## Uso

```tsx
import { PermissionProvider, Can, RequirePermission, useCan } from "@kapiuara/access";

// 1) El adaptador: de dónde salen los permisos del usuario actual (cambia por proyecto).
const resolve = async () => {
  const me = await fetch("/api/me/permisos").then((r) => r.json());
  return { permissions: me.permisos, roles: me.roles };
};

// 2) Lo enchufás una vez, arriba del árbol.
<PermissionProvider resolve={resolve}>
  <App />
</PermissionProvider>;

// 3) Lo usás donde quieras.
<Can do="matricula:write">
  <BotonMatricular />
</Can>;

const puedeVerReportes = useCan("reportes:ver");
```

`resolve` puede ser inline: se pide una sola vez al montar y `reload()` usa siempre el último (si hay
varias cargas en vuelo, gana la más reciente). Si una carga falla (la inicial o un `reload()`), `ready`
pasa a `true`, se descarta el snapshot anterior y los chequeos niegan todo (fail-closed: nunca quedan
concedidos los permisos previos, p. ej. de otro usuario) y `useAccess().error` trae el error, para
distinguir "sin permisos" de "no se pudieron cargar". La próxima carga exitosa vuelve `error` a `null`.

### Comodines

El separador es `:`. Un permiso que termina en `:*` habilita todo lo que cuelga de ese prefijo, en
cualquier nivel. El chequeo recorre cada prefijo de derecha a izquierda (`a:b:c` prueba `a:b:*` y
después `a:*`).

| El usuario tiene | Habilita                         | No habilita                  |
| ---------------- | -------------------------------- | ---------------------------- |
| `reportes:*`     | `reportes:ver`, `reportes:a:b`   | `reportes`, `matricula:ver`  |
| `reportes:a:*`   | `reportes:a:b`, `reportes:a:b:c` | `reportes:ver`, `reportes:a` |

No existe un `"*"` que conceda todo: es un string opaco más y solo coincide consigo mismo.

### `<Can>` mientras cargan los permisos

Mientras el resolver no respondió (`ready: false`), todo chequeo da `false`. Por defecto `<Can>`
muestra `fallback` en ese lapso. Si pasás `loading`, muestra eso hasta que esté listo, y el
"denegado" no parpadea. `fallback` sigue significando "denegado", igual que en `RequirePermission`:

```tsx
<Can do="matricula:write" loading={<Skeleton />} fallback={<SinAcceso />}>
  <BotonMatricular />
</Can>
```

### Navegación

El filtro de navegación (el "layout de permisos") arma el menú solo con lo visible, y alimenta
el rail de `@kapiuara/ui` sin acoplarse. `NavItem<TMeta>` lleva en `meta` lo propio de tu app (ícono,
ruta…) y `filterNav` lo conserva con su tipo:

```ts
import { filterNav, type NavItem } from "@kapiuara/access/nav";
const NAV: NavItem<{ href: string }>[] = [
  { key: "rep", label: "Reportes", perm: "reportes:ver", meta: { href: "/rep" } }
];
const visible = filterNav(NAV, can); // NavItem<{ href: string }>[]
```

## ¿Traigo todo o solo una parte? Las dos, en dos niveles

1. **Tree-shaking (automático):** importás por nombre desde `@kapiuara/access` y el bundler
   **elimina lo que no uses**. Funciona por `"sideEffects": false` + ESM con exports nombrados.
   Si solo usás `useCan`, no se empaqueta `<Can>` ni el guard.
2. **Subpath exports (explícito):** `@kapiuara/access/core` y `@kapiuara/access/nav` son **TS puro sin React**.
   Los traés sueltos si solo querés la lógica (incluso fuera de un front React).

## Seguridad

`<Can>` y el filtro son **UX**: esconden lo que no podés usar. **No son la barrera de seguridad.**
El backend valida SIEMPRE. El front oculta; el server permite.

## Build y tests

- `pnpm build`: tsup genera `dist/` (ESM + `.d.ts`) para `.`, `./core` y `./nav`.
- `pnpm test`: vitest sobre `core`, `nav`, el cargador del provider (puro), `PermissionProvider`, `<Can>` y `RequirePermission` (jsdom).
- `pnpm check`: typecheck + tests (lo corre la CI junto con el resto del monorepo).
