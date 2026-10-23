# kapiuara

Monorepo pnpm con los paquetes compartidos del ecosistema.

> La marca es `kapiuara`. Su significado, las fuentes y la evidencia de disponibilidad están en `BRANDING.md`. Los paquetes siguen `private: true`: todavía no hay nada publicado (el scope `@kapiuara` en npm ya existe).

## Paquetes

- `packages/ui` (`@kapiuara/ui`): design system (React 19). Genera un `.js` + `.d.ts` por módulo en `dist/` (entrada `dist/index.js`) y un único `dist/kapi.css`.
- `packages/access` (`@kapiuara/access`): motor de permisos headless (core, nav, contexto React y `<Can>`).
- `packages/tokens` (`@kapiuara/tokens`): semilla de design tokens (TS + CSS). Por ahora `@kapiuara/ui` mantiene su propia copia en `kapi.css`.

## Comandos (desde la raíz del repo)

```
pnpm install
pnpm typecheck      # pnpm -r typecheck
pnpm test
pnpm build
pnpm build:demo
pnpm check          # gates completos (ui/access: typecheck + lint + format + test; tokens: sin test)
pnpm --filter @kapiuara/ui dev      # demo de ui
pnpm --filter @kapiuara/access dev  # demo de access
pnpm rename-brand <nuevo> --dry-run  # renombre de la marca `kapiuara` (ver CLAUDE.md)
pnpm rename-prefix <nuevo> --dry-run # renombre del prefijo de código `kapi` (ver CLAUDE.md)
```

## Nota

Las carpetas originales `ds-suave/` y `bunny-access/` son el respaldo previo a la migración;
se pueden borrar una vez verificado que todo está en verde aquí.
